//! What a brand new notebook holds: a small, believable set of folders and notes
//! (a book, lists, a budget, a journal) so the first launch shows how Notables
//! looks with real things in it. Made once, when the notebook is made, and
//! afterwards yours to change or delete.

use serde_json::{json, Value};

use crate::core::artifacts::Artifacts;
use crate::core::model::Kind;
use crate::error::Error;

enum Block {
    Para(&'static str),
    Title(&'static str),
    Heading(&'static str),
    Bullets(&'static [&'static str]),
    Checks(&'static [(bool, &'static str)]),
    /// Rows of cells; the first row is the header.
    Table(&'static [&'static [&'static str]]),
    /// A spreadsheet block: (address, typed value) pairs on one sheet.
    Sheet(&'static [(&'static str, &'static str)]),
}

/// The built-in templates, in the order the Templates page shows them.
pub(crate) const TEMPLATE_KINDS: &[&str] = &[
    "checklist",
    "shopping",
    "weekly",
    "goals",
    "project",
    "meeting",
    "study",
    "budget",
    "trip",
    "recipe",
    "journal",
    "minutes",
    "bills",
    "receipt",
    "invoice",
    "debts",
    "client",
    "jobcard",
    "stock",
    "sales",
    "scorecard",
    "leave",
    "fieldlog",
    "chapter",
    "storyboard",
    "character",
    "homework",
    "occurrence",
    "spreadsheet",
];

pub(crate) fn template(kind: &str) -> Result<(String, String, String), Error> {
    let (name, blocks) = match kind {
        "checklist" => (
            "Checklist",
            vec![
                Block::Title("Checklist"),
                Block::Checks(&[(false, "First task")]),
                Block::Para(""),
            ],
        ),
        "meeting" => (
            "Meeting notes",
            vec![
                Block::Title("Meeting notes"),
                Block::Heading("Agenda"),
                Block::Para(""),
                Block::Heading("Notes"),
                Block::Para(""),
                Block::Heading("Next steps"),
                Block::Checks(&[(false, "Follow up")]),
                Block::Para(""),
            ],
        ),
        "journal" => (
            "Journal entry",
            vec![
                Block::Title("Journal"),
                Block::Heading("How I feel"),
                Block::Para(""),
                Block::Heading("What happened today"),
                Block::Para(""),
                Block::Heading("Grateful for"),
                Block::Bullets(&["", "", ""]),
                Block::Heading("Tomorrow"),
                Block::Checks(&[(false, "")]),
            ],
        ),
        "budget" => (
            "Monthly budget",
            vec![
                Block::Title("Monthly budget"),
                Block::Heading("Income"),
                Block::Table(&[&["Source", "Amount"], &["Salary", ""], &["Other", ""]]),
                Block::Heading("Spending"),
                Block::Table(&[
                    &["Item", "Planned", "Spent"],
                    &["Rent", "", ""],
                    &["Food", "", ""],
                    &["Transport", "", ""],
                    &["Savings", "", ""],
                ]),
                Block::Para(""),
            ],
        ),
        "trip" => (
            "Trip plan",
            vec![
                Block::Title("Trip plan"),
                Block::Heading("Where and when"),
                Block::Para(""),
                Block::Heading("Day by day"),
                Block::Table(&[
                    &["Day", "Plan", "Booked"],
                    &["1", "", ""],
                    &["2", "", ""],
                    &["3", "", ""],
                ]),
                Block::Heading("Packing"),
                Block::Checks(&[
                    (false, "Passport and tickets"),
                    (false, "Charger"),
                    (false, "Medicines"),
                ]),
                Block::Para(""),
            ],
        ),
        "weekly" => (
            "Weekly plan",
            vec![
                Block::Title("Weekly plan"),
                Block::Heading("Top three this week"),
                Block::Checks(&[(false, ""), (false, ""), (false, "")]),
                Block::Heading("Monday to Friday"),
                Block::Table(&[
                    &["Day", "Focus", "Done"],
                    &["Mon", "", ""],
                    &["Tue", "", ""],
                    &["Wed", "", ""],
                    &["Thu", "", ""],
                    &["Fri", "", ""],
                ]),
                Block::Heading("Review"),
                Block::Para(""),
            ],
        ),
        "project" => (
            "Project plan",
            vec![
                Block::Title("Project plan"),
                Block::Heading("Goal"),
                Block::Para(""),
                Block::Heading("Milestones"),
                Block::Table(&[
                    &["Milestone", "Owner", "Due", "Status"],
                    &["", "", "", ""],
                    &["", "", "", ""],
                ]),
                Block::Heading("Tasks"),
                Block::Checks(&[(false, "")]),
                Block::Heading("Risks"),
                Block::Bullets(&[""]),
            ],
        ),
        "recipe" => (
            "Recipe",
            vec![
                Block::Title("Recipe"),
                Block::Para("Serves  ·  Prep  ·  Cook"),
                Block::Heading("Ingredients"),
                Block::Bullets(&["", "", ""]),
                Block::Heading("Method"),
                Block::Para(""),
                Block::Heading("Notes"),
                Block::Para(""),
            ],
        ),
        "study" => (
            "Study notes",
            vec![
                Block::Title("Study notes"),
                Block::Heading("Topic"),
                Block::Para(""),
                Block::Heading("Key ideas"),
                Block::Bullets(&["", ""]),
                Block::Heading("Questions"),
                Block::Checks(&[(false, "")]),
                Block::Heading("Summary"),
                Block::Para(""),
            ],
        ),
        "shopping" => (
            "Shopping list",
            vec![
                Block::Title("Shopping list"),
                Block::Heading("Groceries"),
                Block::Checks(&[(false, "")]),
                Block::Heading("Household"),
                Block::Checks(&[(false, "")]),
                Block::Para(""),
            ],
        ),
        "goals" => (
            "Goals",
            vec![
                Block::Title("Goals"),
                Block::Heading("This year"),
                Block::Checks(&[(false, ""), (false, "")]),
                Block::Heading("This month"),
                Block::Checks(&[(false, "")]),
                Block::Heading("Why they matter"),
                Block::Para(""),
            ],
        ),
        "minutes" => (
            "Meeting minutes",
            vec![
                Block::Title("Meeting minutes"),
                Block::Para("Date, time and who was present"),
                Block::Heading("Decisions"),
                Block::Bullets(&["", ""]),
                Block::Heading("Actions"),
                Block::Checks(&[(false, "Name: what, by Friday")]),
                Block::Heading("Next meeting"),
                Block::Para(""),
            ],
        ),
        "bills" => (
            "Bills and payments",
            vec![
                Block::Title("Bills and payments"),
                Block::Table(&[
                    &["Bill", "Due", "Amount", "Paid"],
                    &["", "", "", "no"],
                    &["", "", "", "no"],
                    &["", "", "", "no"],
                ]),
                Block::Para("Keep the confirmation message for each payment."),
            ],
        ),
        "receipt" => (
            "Receipt",
            vec![
                Block::Title("Receipt"),
                Block::Para("Business name, phone and address"),
                Block::Para("Receipt no. 001 · Date · Received from"),
                Block::Table(&[
                    &["Item", "Qty", "Price", "Amount"],
                    &["", "1", "", "=B2*C2"],
                    &["", "1", "", "=B3*C3"],
                    &["", "1", "", "=B4*C4"],
                    &["Total", "", "", "=SUM(D2:D4)"],
                ]),
                Block::Para("Paid by: cash, mobile money or card"),
                Block::Para("Thank you."),
            ],
        ),
        "invoice" => (
            "Invoice",
            vec![
                Block::Title("Invoice"),
                Block::Para("Business name, phone and address"),
                Block::Para("Invoice no. 001 · Date · Due date"),
                Block::Heading("Bill to"),
                Block::Para("Client name, phone and address"),
                Block::Table(&[
                    &["Description", "Qty", "Rate", "Amount"],
                    &["", "1", "", "=B2*C2"],
                    &["", "1", "", "=B3*C3"],
                    &["", "1", "", "=B4*C4"],
                    &["Subtotal", "", "", "=SUM(D2:D4)"],
                    &["Tax", "", "", "0"],
                    &["Total due", "", "", "=D5+D6"],
                ]),
                Block::Heading("How to pay"),
                Block::Para("Bank or mobile money details"),
            ],
        ),
        "debts" => (
            "Who owes who",
            vec![
                Block::Title("Who owes who"),
                Block::Heading("I owe"),
                Block::Checks(&[(false, "Name 0, by 20 Dec")]),
                Block::Heading("Owed to me"),
                Block::Checks(&[(false, "Name 0")]),
            ],
        ),
        "client" => (
            "Client file",
            vec![
                Block::Title("Client file"),
                Block::Para("Name, phone, fitting and collection dates"),
                Block::Heading("Measurements"),
                Block::Table(&[&["Part", "Size"], &["Bust", ""], &["Waist", ""], &["Hip", ""], &["Length", ""]]),
                Block::Heading("Price"),
                Block::Table(&[&["Item", "Amount", "Paid"], &["Total", "", ""], &["Deposit", "", "yes"]]),
                Block::Para(""),
            ],
        ),
        "jobcard" => (
            "Job card",
            vec![
                Block::Title("Job card"),
                Block::Para("Vehicle, owner and phone, date in, promised for"),
                Block::Heading("Complaints"),
                Block::Bullets(&["", ""]),
                Block::Heading("Work done"),
                Block::Checks(&[(false, ""), (false, "")]),
                Block::Heading("Parts and cost"),
                Block::Table(&[&["Part", "Cost"], &["", ""], &["Labour", ""]]),
            ],
        ),
        "stock" => (
            "Stock list",
            vec![
                Block::Title("Stock list"),
                Block::Table(&[
                    &["Item", "In stock", "Reorder at", "Buy price", "Sell price"],
                    &["", "", "", "", ""],
                    &["", "", "", "", ""],
                    &["", "", "", "", ""],
                ]),
                Block::Para("Items under their reorder level are flagged above."),
            ],
        ),
        "sales" => (
            "Daily sales",
            vec![
                Block::Title("Daily sales"),
                Block::Table(&[
                    &["Day", "Cash", "Mobile money", "Total"],
                    &["Mon", "", "", ""],
                    &["Tue", "", "", ""],
                    &["Wed", "", "", ""],
                ]),
            ],
        ),
        "scorecard" => (
            "Interview scorecard",
            vec![
                Block::Title("Interview scorecard"),
                Block::Para("Role and date"),
                Block::Table(&[
                    &["Candidate", "Technical", "Communication", "Culture fit"],
                    &["", "", "", ""],
                    &["", "", "", ""],
                ]),
                Block::Heading("Next steps"),
                Block::Checks(&[(false, "Reference checks")]),
            ],
        ),
        "leave" => (
            "Leave tracker",
            vec![
                Block::Title("Leave tracker"),
                Block::Table(&[
                    &["Staff", "Entitled", "Taken", "Balance"],
                    &["", "21", "", ""],
                    &["", "21", "", ""],
                ]),
            ],
        ),
        "fieldlog" => (
            "Interview log",
            vec![
                Block::Title("Interview log"),
                Block::Table(&[
                    &["ID", "Site", "Length", "Consent", "Transcribed"],
                    &["P01", "", "", "", "no"],
                    &["P02", "", "", "", "no"],
                ]),
                Block::Para("Anonymise names before sharing."),
            ],
        ),
        "chapter" => (
            "Chapter",
            vec![
                Block::Title("Chapter"),
                Block::Para(""),
                Block::Heading("Scene notes"),
                Block::Checks(&[(false, ""), (false, "")]),
            ],
        ),
        "storyboard" => (
            "Storyboard",
            vec![
                Block::Title("Storyboard"),
                Block::Table(&[
                    &["Page", "Panels", "Beat"],
                    &["1", "", ""],
                    &["2", "", ""],
                    &["3", "", ""],
                ]),
                Block::Heading("Deadlines"),
                Block::Checks(&[(false, "Pencils by 12 Dec"), (false, "Inks by 16 Dec")]),
            ],
        ),
        "character" => (
            "Character sheet",
            vec![
                Block::Title("Character sheet"),
                Block::Table(&[
                    &["Name", "Role", "Age", "Secret"],
                    &["", "", "", ""],
                ]),
                Block::Heading("Look and voice"),
                Block::Para(""),
            ],
        ),
        "homework" => (
            "Homework",
            vec![
                Block::Title("Homework"),
                Block::Checks(&[(false, "Maths, page 10"), (false, "Reading, 20 minutes"), (false, "Bring PE kit on Thursday")]),
                Block::Para(""),
            ],
        ),
        "occurrence" => (
            "Occurrence book",
            vec![
                Block::Title("Occurrence book"),
                Block::Para("Date and officers on duty"),
                Block::Bullets(&["06:00 Duty commenced", ""]),
                Block::Heading("Follow up"),
                Block::Checks(&[(false, "")]),
            ],
        ),
        "spreadsheet" => (
            "Spreadsheet",
            vec![
                Block::Title("Spreadsheet"),
                Block::Sheet(&[
                    ("A1", "Item"),
                    ("B1", "Qty"),
                    ("C1", "Price"),
                    ("D1", "Total"),
                    ("D2", "=B2*C2"),
                    ("D3", "=B3*C3"),
                    ("D4", "=B4*C4"),
                    ("A6", "Total"),
                    ("D6", "=SUM(D2:D5)"),
                ]),
                Block::Para(""),
            ],
        ),
        "blank" => ("Untitled", vec![Block::Title(""), Block::Para("")]),
        _ => return Err(Error::NotFound),
    };
    let (body, text) = document(&blocks);
    Ok((name.into(), body, text))
}

pub(crate) fn text_node(text: &str) -> Value {
    json!({"type":"text","text":text,"detail":0,"format":0,"mode":"normal","style":"","version":1})
}

pub(crate) fn element(kind: &str, extra: Value, children: Vec<Value>) -> Value {
    let mut node = json!({
        "type": kind, "children": children, "direction": "ltr",
        "format": "", "indent": 0, "version": 1
    });
    if let (Some(node), Some(extra)) = (node.as_object_mut(), extra.as_object()) {
        node.extend(extra.clone());
    }

    node
}

pub(crate) fn list(kind: &str, items: Vec<Value>) -> Value {
    let tag = "ul";
    element(
        "list",
        json!({"listType": kind, "start": 1, "tag": tag}),
        items,
    )
}

pub(crate) fn item(text: &str, value: usize, checked: Option<bool>) -> Value {
    let mut extra = json!({ "value": value });
    if let Some(checked) = checked {
        extra["checked"] = json!(checked);
    }

    element("listitem", extra, vec![text_node(text)])
}

/// The editor's JSON for `blocks`, and the plain lines the list and search read.
fn document(blocks: &[Block]) -> (String, String) {
    let mut nodes = Vec::new();
    let mut lines: Vec<String> = Vec::new();
    for block in blocks {
        match block {
            Block::Para(text) => {
                nodes.push(element("paragraph", json!({}), vec![text_node(text)]));
                lines.push((*text).to_owned());
            }
            Block::Title(text) => {
                nodes.push(element(
                    "heading",
                    json!({"tag": "h1"}),
                    vec![text_node(text)],
                ));
                lines.push((*text).to_owned());
            }
            Block::Heading(text) => {
                nodes.push(element(
                    "heading",
                    json!({"tag": "h2"}),
                    vec![text_node(text)],
                ));
                lines.push(format!("## {text}"));
            }
            Block::Bullets(items) => {
                let rows = items
                    .iter()
                    .enumerate()
                    .map(|(i, t)| item(t, i + 1, None))
                    .collect();
                nodes.push(list("bullet", rows));
                lines.extend(items.iter().map(|t| format!("- {t}")));
            }
            Block::Table(rows) => {
                let body = rows
                    .iter()
                    .enumerate()
                    .map(|(r, cells)| {
                        let cells = cells
                            .iter()
                            .map(|text| {
                                element(
                                    "tablecell",
                                    json!({"headerState": if r == 0 { 1 } else { 0 }, "colSpan": 1, "rowSpan": 1}),
                                    vec![element("paragraph", json!({}), vec![text_node(text)])],
                                )
                            })
                            .collect();
                        element("tablerow", json!({}), cells)
                    })
                    .collect();
                nodes.push(element("table", json!({}), body));
                lines.extend(
                    rows.iter()
                        .map(|cells| format!("| {} |", cells.join(" | "))),
                );
            }
            Block::Sheet(cells) => {
                let typed: serde_json::Map<String, Value> = cells
                    .iter()
                    .map(|(address, value)| ((*address).to_owned(), json!({ "v": value })))
                    .collect();
                nodes.push(json!({
                    "type": "sheet",
                    "version": 1,
                    "data": {
                        "active": 0,
                        "sheets": [{
                            "name": "Sheet 1",
                            "rows": 60,
                            "cols": 14,
                            "cells": typed,
                            "widths": {},
                            "frozenRows": 1,
                            "frozenCols": 0,
                        }],
                    },
                }));
                // Plain text as a grid, so a card can draw the sheet like a table.
                let spot = |address: &str| {
                    let col = address
                        .bytes()
                        .take_while(u8::is_ascii_alphabetic)
                        .fold(0, |n, b| n * 26 + (b.to_ascii_uppercase() - b'A') as usize + 1);
                    let row = address
                        .trim_start_matches(|c: char| c.is_ascii_alphabetic())
                        .parse::<usize>()
                        .unwrap_or(1);
                    (row.max(1) - 1, col.max(1) - 1)
                };
                let height = cells.iter().map(|(a, _)| spot(a).0 + 1).max().unwrap_or(0);
                let width = cells.iter().map(|(a, _)| spot(a).1 + 1).max().unwrap_or(0);
                let mut grid = vec![vec![String::new(); width]; height];
                for (address, value) in cells.iter() {
                    let (r, c) = spot(address);
                    grid[r][c] = (*value).to_owned();
                }
                lines.extend(grid.iter().map(|row| format!("| {} |", row.join(" | "))));
            }
            Block::Checks(items) => {
                let rows = items
                    .iter()
                    .enumerate()
                    .map(|(i, (done, t))| item(t, i + 1, Some(*done)))
                    .collect();
                nodes.push(list("check", rows));
                lines.extend(
                    items
                        .iter()
                        .map(|(done, t)| format!("- [{}] {t}", if *done { "x" } else { " " })),
                );
            }
        }
    }
    let root = element("root", json!({}), nodes);

    (json!({ "root": root }).to_string(), lines.join("\n"))
}

fn note(
    artifacts: &mut Artifacts,
    parent: Option<&str>,
    name: &str,
    blocks: &[Block],
) -> Result<(), Error> {
    let made = artifacts.create(name, Kind::File, parent.map(str::to_owned))?;
    let (body, text) = document(blocks);
    artifacts.update_body(&made.id, &body, &text)?;

    Ok(())
}

/// A welcome note: it sits at the top of the notebook until the person is done with it.
fn guide(artifacts: &mut Artifacts, name: &str, blocks: &[Block]) -> Result<(), Error> {
    let made = artifacts.create_guide(name)?;
    let (body, text) = document(blocks);
    artifacts.update_body(&made.id, &body, &text)?;

    Ok(())
}

fn folder(artifacts: &mut Artifacts, parent: Option<&str>, name: &str) -> Result<String, Error> {
    Ok(artifacts
        .create(name, Kind::Folder, parent.map(str::to_owned))?
        .id)
}

pub fn seed(a: &mut Artifacts) -> Result<(), Error> {
    use Block::*;

    guide(
        a,
        "Welcome to Notables",
        &[
            Title("Welcome to Notables"),
            Para("Everything here is yours, kept on this device and sealed with a key only it holds. Write on the first line and that becomes the note's name."),
            Heading("Try this"),
            Checks(&[
                (true, "Open this note"),
                (false, "Make a note with Ctrl N"),
                (false, "Drag a note into a folder"),
                (false, "Type #ideas in any note to tag it"),
                (false, "Delete this note when you are done with it"),
            ]),
        ],
    )?;

    let fiction = folder(a, None, "Fiction")?;
    let salt = folder(a, Some(&fiction), "The Salt Road")?;
    note(
        a,
        Some(&salt),
        "Chapter 1",
        &[
            Title("Chapter 1"),
            Heading("The caravan leaves"),
            Para("The caravan left before the heat, when the dunes were still the colour of ash and the camels walked as if they were asleep. Imara counted the water skins twice, then a third time, because counting was the only part of the journey she could control."),
            Para("Behind her the city folded into the haze until only the minarets were left, thin as needles, and then not even those."),
        ],
    )?;
    note(
        a,
        Some(&salt),
        "Chapter 2",
        &[
            Title("Chapter 2"),
            Heading("Noon"),
            Para("By noon the road had become a rumour. Somewhere ahead was the well at Teru, and behind them, everything they had agreed not to talk about."),
            Para("Teodor rode beside her without speaking. He had a way of being silent that made the silence feel like a gift, and she was careful not to spend it."),
        ],
    )?;
    note(
        a,
        Some(&salt),
        "Chapter 3",
        &[
            Title("Chapter 3"),
            Heading("The well at Teru"),
            Para("The well was dry, which she had half expected, and there was a man sitting at the edge of it, which she had not."),
            Bullets(&[
                "Who is he, and how long has he been waiting?",
                "Does Teodor know him?",
                "Water left for two more days",
            ]),
        ],
    )?;
    note(
        a,
        Some(&fiction),
        "Reading list",
        &[
            Title("Reading list"),
            Checks(&[
                (true, "Invisible Cities"),
                (true, "The Dispossessed"),
                (false, "Piranesi"),
                (false, "A Pale View of Hills"),
                (false, "The Remains of the Day"),
            ]),
        ],
    )?;

    let home = folder(a, None, "Home")?;
    note(
        a,
        Some(&home),
        "Mia's birthday",
        &[
            Title("Mia's birthday"),
            Para("Party on 20 December 2026, in the park by the old bridge."),
            Checks(&[
                (true, "Send the invitations"),
                (false, "Order the cake"),
                (false, "Wrap the book"),
                (false, "Borrow folding chairs"),
            ]),
        ],
    )?;
    note(
        a,
        Some(&home),
        "Home Wi-Fi and logins",
        &[
            Title("Home Wi-Fi and logins"),
            Para("Wi-Fi network: Teru-5G"),
            Para("Wi-Fi password: correct-horse-battery"),
            Para("Router login: admin"),
            Para("Router password: tomato-fence-42"),
        ],
    )?;
    note(
        a,
        Some(&home),
        "Fuel log",
        &[
            Title("Fuel log"),
            Table(&[
                &["Date", "Litres", "Cost", "Km"],
                &["2 Nov", "41.2", "62.80", "612"],
                &["14 Nov", "38.7", "59.10", "580"],
                &["27 Nov", "43.0", "65.90", "640"],
                &["3 Dec", "40.5", "61.70", "598"],
                &["Total", "=SUM(B2:B5)", "=SUM(C2:C5)", "=SUM(D2:D5)"],
            ]),
        ],
    )?;
    note(
        a,
        Some(&home),
        "Shopping list",
        &[
            Title("Shopping list"),
            Checks(&[
                (false, "Oat milk"),
                (false, "Sourdough"),
                (true, "Eggs"),
                (false, "Tomatoes, the good ones"),
                (false, "Basil"),
                (false, "Dishwasher tablets"),
            ]),
        ],
    )?;
    note(
        a,
        Some(&home),
        "December budget",
        &[
            Title("December budget"),
            Heading("Income"),
            Bullets(&["Salary 3,200", "Freelance 450"]),
            Heading("Spending"),
            Bullets(&[
                "Rent 1,150",
                "Groceries 380",
                "Gifts 300",
                "Travel home 220",
                "Everything else 400",
            ]),
            Para("Left over: 1,200. Put 800 of it away before the new year."),
        ],
    )?;
    note(
        a,
        Some(&home),
        "Ideas for the garden",
        &[
            Title("Ideas for the garden"),
            Para("Plant tomatoes along the south fence and put the herbs by the kitchen door. #garden #outdoors"),
            Bullets(&["Compost bin by the shed", "Raised bed for beans", "Fix the gate latch"]),
        ],
    )?;

    let journal = folder(a, None, "Journal")?;
    note(
        a,
        Some(&journal),
        "A slow Sunday",
        &[
            Title("A slow Sunday"),
            Para("Woke up late, made coffee, and did nothing useful until noon. Walked to the market, bought more basil than I need. Called Mum. Read three chapters and fell asleep with the lamp on."),
            Para("I want more days like this. #journal"),
        ],
    )?;

    Ok(())
}
