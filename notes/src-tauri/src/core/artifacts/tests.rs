use super::*;

#[test]
fn starts_with_the_two_defaults() {
    let names: Vec<_> = Artifacts::default()
        .list()
        .into_iter()
        .map(|a| a.name)
        .collect();
    assert_eq!(names, ["All notes", "Basics"]);
}

#[test]
fn creates_with_a_trimmed_name_and_a_new_id() {
    let mut artifacts = Artifacts::default();
    let first = artifacts.create("  Books ", Kind::Folder, None).unwrap();
    let second = artifacts.create("Budgets", Kind::Folder, None).unwrap();
    assert_eq!(first.name, "Books");
    assert_ne!(first.id, second.id);
    assert_eq!(artifacts.list().len(), 4);
}

#[test]
fn rejects_an_empty_name() {
    let mut artifacts = Artifacts::default();
    assert!(matches!(
        artifacts.create("   ", Kind::File, None),
        Err(Error::EmptyName)
    ));
    assert!(matches!(
        artifacts.rename("basics", ""),
        Err(Error::EmptyName)
    ));
}

#[test]
fn renames_and_deletes_basics() {
    let mut artifacts = Artifacts::default();
    assert_eq!(
        artifacts.rename("basics", "Journal").unwrap().name,
        "Journal"
    );
    artifacts.delete("basics").unwrap();
    assert_eq!(artifacts.list().len(), 1);
}

#[test]
fn protects_all_notes() {
    let mut artifacts = Artifacts::default();
    assert!(matches!(
        artifacts.rename("all", "Mine"),
        Err(Error::Protected)
    ));
    assert!(matches!(artifacts.delete("all"), Err(Error::Protected)));
}

#[test]
fn reports_a_missing_artifact() {
    let mut artifacts = Artifacts::default();
    assert!(matches!(
        artifacts.rename("nope", "X"),
        Err(Error::NotFound)
    ));
    assert!(matches!(artifacts.delete("nope"), Err(Error::NotFound)));
}

#[test]
fn any_artifact_can_hold_others() {
    let mut artifacts = Artifacts::default();
    let folder = artifacts
        .create("Reading", Kind::Folder, Some("basics".into()))
        .unwrap();
    let file = artifacts
        .create("Deep Work", Kind::File, Some(folder.id.clone()))
        .unwrap();
    assert_eq!(file.parent_id.as_deref(), Some(folder.id.as_str()));
    // A file becomes a branch the moment it holds something.
    let inner = artifacts
        .create("Notes", Kind::File, Some(file.id.clone()))
        .unwrap();
    assert_eq!(inner.parent_id.as_deref(), Some(file.id.as_str()));
    assert!(matches!(
        artifacts.create("Lost", Kind::File, Some("missing".into())),
        Err(Error::NotFound)
    ));
}

#[test]
fn deleting_a_folder_removes_everything_inside() {
    let mut artifacts = Artifacts::default();
    let folder = artifacts
        .create("Reading", Kind::Folder, Some("basics".into()))
        .unwrap();
    let sub = artifacts
        .create("2026", Kind::Folder, Some(folder.id.clone()))
        .unwrap();
    artifacts
        .create("Deep Work", Kind::File, Some(sub.id))
        .unwrap();
    artifacts.delete(&folder.id).unwrap();
    let names: Vec<_> = artifacts.list().into_iter().map(|a| a.name).collect();
    assert_eq!(names, ["All notes", "Basics"]);
}

#[test]
fn moves_into_a_parent_and_before_a_sibling() {
    let mut artifacts = Artifacts::default();
    let a = artifacts.create("A", Kind::File, None).unwrap();
    let b = artifacts.create("B", Kind::File, None).unwrap();
    artifacts.move_to(&b.id, None, Some(a.id.clone())).unwrap();
    let names: Vec<_> = artifacts.list().into_iter().map(|a| a.name).collect();
    assert_eq!(names, ["All notes", "Basics", "B", "A"]);

    let moved = artifacts
        .move_to(&a.id, Some("basics".into()), None)
        .unwrap();
    assert_eq!(moved.parent_id.as_deref(), Some("basics"));
}

#[test]
fn refuses_to_move_into_itself_or_protected() {
    let mut artifacts = Artifacts::default();
    let a = artifacts.create("A", Kind::File, None).unwrap();
    let b = artifacts
        .create("B", Kind::File, Some(a.id.clone()))
        .unwrap();
    assert!(matches!(
        artifacts.move_to(&a.id, Some(b.id), None),
        Err(Error::Cycle)
    ));
    assert!(matches!(
        artifacts.move_to(&a.id, Some(a.id.clone()), None),
        Err(Error::Cycle)
    ));
    assert!(matches!(
        artifacts.move_to("all", Some(a.id), None),
        Err(Error::Protected)
    ));
}
