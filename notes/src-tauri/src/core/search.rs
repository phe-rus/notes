//! Disposable in memory prefix index. No readable search database is written.
use crate::core::model::{Artifact, Kind};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap, HashSet};

fn words(text: &str) -> Vec<String> {
    text.to_lowercase()
        .split(|c: char| !c.is_alphanumeric() && c != '_')
        .filter(|s| !s.is_empty())
        .map(String::from)
        .collect()
}

#[derive(Default)]
pub struct SearchIndex {
    terms: BTreeMap<String, HashSet<String>>,
    records: HashMap<String, Vec<String>>,
}

#[derive(Default, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct SearchFilter {
    pub folder_id: Option<String>,
    pub tag: Option<String>,
    pub templates_only: bool,
    pub modified_since: Option<u64>,
    pub sort_recent: bool,
}
#[derive(Serialize)]
pub struct SearchHit {
    pub artifact: Artifact,
    pub snippet: String,
}
#[derive(Serialize)]
pub struct SearchResults {
    pub hits: Vec<SearchHit>,
    pub total: usize,
}

impl SearchIndex {
    pub fn upsert(&mut self, item: &Artifact) {
        if let Some(old) = self.records.remove(&item.id) {
            for word in old {
                if let Some(ids) = self.terms.get_mut(&word) {
                    ids.remove(&item.id);
                    if ids.is_empty() {
                        self.terms.remove(&word);
                    }
                }
            }
        }
        if item.kind != Kind::File || item.trashed_at.is_some() || !item.feeds_views() {
            return;
        }
        let unique: HashSet<_> = words(&format!("{} {}", item.name, item.text))
            .into_iter()
            .collect();
        for word in &unique {
            self.terms
                .entry(word.clone())
                .or_default()
                .insert(item.id.clone());
        }
        self.records
            .insert(item.id.clone(), unique.into_iter().collect());
    }

    pub fn query(&self, query: &str, filter: &SearchFilter, items: &[Artifact]) -> SearchResults {
        let terms = words(query);
        if terms.is_empty() {
            return SearchResults {
                hits: Vec::new(),
                total: 0,
            };
        }
        let mut candidates: Option<HashSet<String>> = None;
        for term in &terms {
            let mut matching = HashSet::new();
            for (word, ids) in self.terms.range(term.clone()..) {
                if !word.starts_with(term) {
                    break;
                }
                matching.extend(ids.iter().cloned());
            }
            candidates = Some(match candidates {
                None => matching,
                Some(previous) => previous.intersection(&matching).cloned().collect(),
            });
        }
        let candidates = candidates.unwrap_or_default();
        let mut ranked: Vec<_> = items
            .iter()
            .filter(|a| candidates.contains(&a.id) && a.trashed_at.is_none() && a.feeds_views())
            .filter(|a| !filter.templates_only || a.is_template)
            .filter(|a| {
                filter
                    .modified_since
                    .is_none_or(|date| a.updated_at >= date)
            })
            .filter(|a| {
                filter.tag.as_ref().is_none_or(|tag| {
                    a.text.split_whitespace().any(|word| {
                        word.trim_end_matches(|c: char| {
                            !c.is_alphanumeric() && c != '_' && c != '-'
                        })
                        .eq_ignore_ascii_case(tag)
                    })
                })
            })
            .filter(|a| {
                filter.folder_id.as_ref().is_none_or(|folder| {
                    let mut parent = a.parent_id.as_deref();
                    for _ in 0..items.len() {
                        let Some(id) = parent else {
                            break;
                        };
                        if id == folder {
                            return true;
                        }
                        parent = items
                            .iter()
                            .find(|p| p.id == id)
                            .and_then(|p| p.parent_id.as_deref());
                    }
                    false
                })
            })
            .map(|a| {
                let title = a.name.to_lowercase();
                let score = terms
                    .iter()
                    .filter(|term| title.contains(term.as_str()))
                    .count();
                (score, a)
            })
            .collect();
        ranked.sort_by(|(sa, a), (sb, b)| {
            (if filter.sort_recent {
                std::cmp::Ordering::Equal
            } else {
                sb.cmp(sa)
            })
            .then(b.updated_at.cmp(&a.updated_at))
            .then(a.id.cmp(&b.id))
        });
        let total = ranked.len();
        let hits = ranked
            .into_iter()
            .take(100)
            .map(|(_, a)| {
                let line = a
                    .text
                    .lines()
                    .skip(1)
                    .find(|line| terms.iter().any(|t| line.to_lowercase().contains(t)))
                    .unwrap_or(&a.text);
                SearchHit {
                    artifact: a.clone(),
                    snippet: line.chars().take(240).collect(),
                }
            })
            .collect();
        SearchResults { hits, total }
    }
}
