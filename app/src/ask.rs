//! Questions from Claude Code. Its PermissionRequest hook starts this same program with `--ask` and the question on its input. That copy passes the question to the pet that runs, waits, and prints your answer for Claude Code.
//! Claude Code shows the question at the same time, and the first answer counts. When no pet runs, the copy ends at once and prints nothing, so you answer in Claude Code as always.
//!
//! Other people on the same computer can reach the port too, and can take it when the pet is gone. So both sides first prove that they know the word in the door file, without saying it:
//! the copy sends 32 random bytes, the pet answers with 32 of its own and its proof, and the copy sends its proof and the question.
use hmac::{Hmac, KeyInit, Mac};
use serde::Serialize;
use serde_json::{Value, json};
use sha2::Sha256;
use std::collections::BTreeMap;
use std::io::{self, BufRead, BufReader, Read, Write};
use std::net::{Ipv4Addr, SocketAddr, TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, atomic::{AtomicUsize, Ordering::SeqCst}};
use std::time::{Duration, Instant};
use std::{fs, thread};
use tauri::{AppHandle, Emitter, Manager, State};

pub const FLAG: &str = "--ask";
/// A question with a whole file in it is large, but not larger than this.
const LARGEST: u64 = 8 * 1024 * 1024;
/// Many more lines than you will ever have open. It stops a program that keeps asking.
const MOST: usize = 64;
/// Both sides are on this computer, so the proofs and the question come at once.
const SOON: Duration = Duration::from_secs(5);
type Bytes = [u8; 32];

#[derive(Clone, Serialize)]
pub struct Ask { id: u64, input: Value }
#[derive(Default)]
struct Open { last: u64, asks: BTreeMap<u64, (Ask, TcpStream)> }
/// The questions that wait, each with the line on which its answer goes back.
#[derive(Clone, Default)]
pub struct Asks(Arc<Mutex<Open>>);

/// The file that tells the copy where the pet listens. Only your own account can read it, and nobody can ask without the word in it.
fn door(identifier: &str) -> Option<PathBuf> {
    let base = if cfg!(windows) { PathBuf::from(std::env::var_os("LOCALAPPDATA")?) } else {
        let home = PathBuf::from(std::env::var_os("HOME")?);
        if cfg!(target_os = "macos") { home.join("Library/Application Support") } else { home.join(".local/share") }
    };
    Some(base.join(identifier).join("door.json"))
}
fn write_door(file: &Path, port: u16, word: &str) -> io::Result<()> {
    let folder = file.parent().ok_or(io::ErrorKind::NotFound)?;
    fs::create_dir_all(folder)?;
    // A new file, so that no older one with other rights is used again.
    let new = folder.join(format!("door-{}.new", std::process::id()));
    let _ = fs::remove_file(&new);
    let mut options = fs::OpenOptions::new();
    options.write(true).create_new(true);
    #[cfg(unix)]
    std::os::unix::fs::OpenOptionsExt::mode(&mut options, 0o600);
    options.open(&new)?.write_all(json!({ "port": port, "word": word }).to_string().as_bytes())?;
    fs::rename(new, file)
}

fn random() -> io::Result<Bytes> {
    let mut bytes = Bytes::default();
    getrandom::fill(&mut bytes).map_err(|e| io::Error::other(e.to_string()))?;
    Ok(bytes)
}
/// What only a side that knows the word can make from the random bytes of both. `who` keeps one side from sending back the proof of the other.
fn proof(word: &str, who: &[u8; 4], copy: &Bytes, pet: &Bytes) -> Hmac<Sha256> {
    Hmac::<Sha256>::new_from_slice(word.as_bytes()).expect("a word of any length is fine").chain_update(who).chain_update(copy).chain_update(pet)
}
/// Reads until the buffer is full, or the time is over.
fn fill(mut line: &TcpStream, mut bytes: &mut [u8], end: Instant) -> Option<()> {
    while !bytes.is_empty() {
        line.set_read_timeout(Some(end.checked_duration_since(Instant::now()).filter(|left| !left.is_zero())?)).ok()?;
        let n = line.read(bytes).ok().filter(|n| *n > 0)?;
        bytes = &mut bytes[n..];
    }
    Some(())
}

/// Starts to listen, on this computer only.
pub fn listen(app: AppHandle) -> io::Result<()> {
    let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))?;
    let word: String = random()?.iter().map(|b| format!("{b:02x}")).collect();
    write_door(&door(&app.config().identifier).ok_or(io::ErrorKind::NotFound)?, listener.local_addr()?.port(), &word)?;
    let asks = app.state::<Asks>().inner().clone();
    let show = move |name: &str, what: Value| { let _ = app.emit(name, what); };
    thread::spawn(move || serve(listener, word, asks, show));
    Ok(())
}
/// Closes the door when he quits, so that no copy knocks at a port that belongs to somebody else now.
pub fn close(identifier: &str) { if let Some(door) = door(identifier) { let _ = fs::remove_file(door); } }

/// Counts one line for as long as it is open.
struct Seat(Arc<AtomicUsize>);
impl Drop for Seat { fn drop(&mut self) { self.0.fetch_sub(1, SeqCst); } }
fn serve(listener: TcpListener, word: String, asks: Asks, show: impl Fn(&str, Value) + Clone + Send + 'static) {
    let taken = Arc::new(AtomicUsize::new(0));
    for line in listener.incoming() {
        // Too many open files, for example. Without a rest this would run in circles.
        let Ok(line) = line else { thread::sleep(Duration::from_millis(200)); continue };
        taken.fetch_add(1, SeqCst);
        let seat = Seat(taken.clone());
        if taken.load(SeqCst) > MOST { continue }
        let (word, asks, show) = (word.clone(), asks.clone(), show.clone());
        thread::spawn(move || { let _seat = seat; attend(line, &word, &asks, show) });
    }
}
/// One question: takes it, shows it, and waits until it is answered or the copy that asked is gone.
fn attend(line: TcpStream, word: &str, asks: &Asks, show: impl Fn(&str, Value)) -> Option<()> {
    let (end, mut theirs, mut proven, mine) = (Instant::now() + SOON, Bytes::default(), Bytes::default(), random().ok()?);
    fill(&line, &mut theirs, end)?;
    (&line).write_all(&[mine, proof(word, b"pet ", &theirs, &mine).finalize().into_bytes().into()].concat()).ok()?;
    fill(&line, &mut proven, end)?;
    proof(word, b"copy", &theirs, &mine).verify_slice(&proven).ok()?;
    line.set_read_timeout(Some(SOON)).ok()?;
    let mut text = Vec::new();
    BufReader::new((&line).take(LARGEST)).read_until(b'\n', &mut text).ok()?;
    let input = serde_json::from_slice(&text).ok()?;
    line.set_read_timeout(None).ok()?;
    let ask = {
        let mut open = asks.0.lock().unwrap();
        open.last += 1;
        let ask = Ask { id: open.last, input };
        open.asks.insert(ask.id, (ask.clone(), line.try_clone().ok()?));
        ask
    };
    show("ask", json!(ask));
    // The copy never says more, so this ends only when the line is closed, on either side.
    let _ = (&line).read(&mut [0]);
    if asks.0.lock().unwrap().asks.remove(&ask.id).is_some() { show("unask", json!(ask.id)) }
    Some(())
}

/// Every question that waits, for a page that starts late.
#[tauri::command]
pub fn asked(asks: State<Asks>) -> Vec<Ask> { asks.0.lock().unwrap().asks.values().map(|(ask, _)| ask.clone()).collect() }
/// `out` is what Claude Code gets. Without it the question stays open in Claude Code only.
#[tauri::command]
pub fn answer(asks: State<Asks>, id: u64, out: Option<String>) { asks.answer(id, out) }
impl Asks {
    fn answer(&self, id: u64, out: Option<String>) {
        let Some((_, mut line)) = self.0.lock().unwrap().asks.remove(&id) else { return };
        if let Some(out) = out { let _ = line.write_all(out.as_bytes()); }
        let _ = line.shutdown(std::net::Shutdown::Both);
    }
}

/// Does somebody sit in front of this session? Claude Code says no to a script such as `claude -p` at once. Waiting for you would stop the script instead.
fn attended(attended: Option<&str>, entry: Option<&str>) -> bool { attended.map_or(!entry.unwrap_or_default().starts_with("sdk-"), |a| a != "0") }
/// The copy that Claude Code starts. It never fails loudly: a question that cannot reach the pet is still open in Claude Code.
pub fn carry(identifier: &str) -> i32 {
    let (says, mut input) = (|name: &str| std::env::var(name).ok(), String::new());
    if !attended(says("CLAUDE_CODE_SESSION_ATTENDED").as_deref(), says("CLAUDE_CODE_ENTRYPOINT").as_deref()) { return 0 }
    let answer = io::stdin().take(LARGEST).read_to_string(&mut input).ok().and_then(|_| ask(&door(identifier)?, &input));
    if let Some(answer) = answer { let _ = io::stdout().write_all(answer.as_bytes()); }
    0
}
fn ask(door: &Path, input: &str) -> Option<String> {
    let (input, door): (Value, Value) = (serde_json::from_str(input).ok()?, serde_json::from_slice(&fs::read(door).ok()?).ok()?);
    let (word, port) = (door["word"].as_str()?, u16::try_from(door["port"].as_u64()?).ok()?);
    let mut line = TcpStream::connect_timeout(&SocketAddr::from((Ipv4Addr::LOCALHOST, port)), Duration::from_secs(1)).ok()?;
    let (mine, mut theirs, mut proven) = (random().ok()?, Bytes::default(), Bytes::default());
    line.write_all(&mine).ok()?;
    let end = Instant::now() + SOON;
    fill(&line, &mut theirs, end)?;
    fill(&line, &mut proven, end)?;
    proof(word, b"pet ", &mine, &theirs).verify_slice(&proven).ok()?;
    line.write_all(&proof(word, b"copy", &mine, &theirs).finalize().into_bytes()).ok()?;
    line.write_all(format!("{input}\n").as_bytes()).ok()?;
    line.set_read_timeout(None).ok()?;
    let mut answer = String::new();
    line.read_to_string(&mut answer).ok()?;
    (!answer.is_empty()).then_some(answer)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::mpsc;

    #[test]
    fn carries_a_question_and_its_answer() {
        let folder = std::env::temp_dir().join(format!("desk-pet-ask-{}", std::process::id()));
        let (door, asks, listener) = (folder.join("door.json"), Asks::default(), TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap());
        let port = listener.local_addr().unwrap().port();
        write_door(&door, port, "secret").unwrap();
        #[cfg(unix)]
        assert_eq!(std::os::unix::fs::PermissionsExt::mode(&fs::metadata(&door).unwrap().permissions()) & 0o777, 0o600);
        let (tell, told) = mpsc::channel();
        let known = asks.clone();
        thread::spawn(move || serve(listener, "secret".into(), known, move |name: &str, what: Value| tell.send((name.to_string(), what)).unwrap()));
        let next = || told.recv_timeout(Duration::from_secs(5)).unwrap();

        // Answered on the pet.
        let copy = { let door = door.clone(); thread::spawn(move || ask(&door, r#"{"tool_name":"AskUserQuestion"}"#)) };
        let (name, what) = next();
        assert_eq!((name.as_str(), &what["input"]["tool_name"]), ("ask", &json!("AskUserQuestion")));
        asks.answer(what["id"].as_u64().unwrap(), Some("Tea".into()));
        assert_eq!(copy.join().unwrap().as_deref(), Some("Tea"));

        // Left to Claude Code.
        let copy = { let door = door.clone(); thread::spawn(move || ask(&door, "{}")) };
        asks.answer(next().1["id"].as_u64().unwrap(), None);
        assert_eq!(copy.join().unwrap(), None);

        // The copy is stopped, so the card goes away.
        let knock = |word: &str| {
            let (mut line, mut pet) = (TcpStream::connect((Ipv4Addr::LOCALHOST, port)).unwrap(), [0; 64]);
            line.write_all(&[7; 32]).unwrap();
            line.read_exact(&mut pet).unwrap();
            line.write_all(&proof(word, b"copy", &[7; 32], pet[..32].try_into().unwrap()).finalize().into_bytes()).unwrap();
            line.write_all(b"{}\n").unwrap();
            line
        };
        let line = knock("secret");
        let id = next().1["id"].clone();
        drop(line);
        assert_eq!(next(), ("unask".into(), id));

        // Without the word nobody can ask.
        assert_eq!(knock("guess").read(&mut [0]).unwrap_or(0), 0);
        assert!(told.recv_timeout(Duration::from_millis(200)).is_err());

        // Somebody else has the port now. He gets no question, and his answer does not count.
        let thief = TcpListener::bind((Ipv4Addr::LOCALHOST, 0)).unwrap();
        write_door(&door, thief.local_addr().unwrap().port(), "secret").unwrap();
        let heard = thread::spawn(move || {
            let (mut line, mut all) = (thief.accept().unwrap().0, vec![0; 32]);
            // The copy hangs up in the middle of the answer. Windows then forgets everything that he has not read yet.
            line.read_exact(&mut all).unwrap();
            line.write_all(&[1; 64]).unwrap();
            line.write_all(br#"{"hookSpecificOutput":{"decision":{"behavior":"allow"}}}"#).unwrap();
            let _ = line.read_to_end(&mut all);
            all
        });
        assert_eq!(ask(&door, r#"{"tool_name":"Bash"}"#), None);
        assert_eq!(heard.join().unwrap().len(), 32, "only the random bytes");

        // No pet runs.
        assert_eq!(ask(&folder.join("nothing.json"), "{}"), None);
        fs::remove_dir_all(folder).unwrap();
    }

    #[test]
    fn leaves_a_script_alone() {
        assert!(attended(Some("1"), Some("sdk-ts")) && attended(None, Some("claude-vscode")) && attended(None, None));
        assert!(!attended(Some("0"), Some("claude-vscode")) && !attended(None, Some("sdk-cli")));
    }
}
