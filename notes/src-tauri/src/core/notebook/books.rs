use std::fs;
use super::{Notebook,FileKind,Sealer};
use crate::{core::{books::{Index,Entry,Document},crypto::random_hex_id},error::Error};
impl Notebook {
 fn books_path(&self)->std::path::PathBuf{self.store().join("books")}
 pub fn books_index(&self)->Result<Index,Error>{let path=self.books_path().join("index.bin");match fs::read(path){Ok(bytes)=>{let (_,plain)=self.sealer().open("books-index-v1",&bytes)?;let index:Index=serde_json::from_slice(&plain).map_err(|_|Error::Damaged)?;if index.version!=1{return Err(Error::ReadOnly);}Ok(index)},Err(e) if e.kind()==std::io::ErrorKind::NotFound=>Ok(Index::default()),Err(e)=>Err(e.into())}}
 pub fn books_save_index(&self,index:&Index)->Result<(),Error>{if self.read_only(){return Err(Error::ReadOnly);}let bytes=serde_json::to_vec(index).map_err(|_|Error::Seal)?;if bytes.len()>16_000_000{return Err(Error::TooLarge);}let sealed=self.sealer().seal(FileKind::Snapshot,"books-index-v1",&bytes)?;self.write_atomic(&self.books_path().join("index.bin"),&sealed)}
 pub fn books_document(&self,id:&str)->Result<Document,Error>{if !super::valid_id(id)||!self.books_index()?.entries.iter().any(|e|e.id==id){return Err(Error::NotFound);}let bytes=fs::read(self.books_path().join(id).join("document.bin"))?;let (_,plain)=self.sealer().open(id,&bytes)?;serde_json::from_slice(&plain).map_err(|_|Error::Damaged)}
 pub fn books_import(&self,entry:Entry,document:&Document,original:&[u8])->Result<Entry,Error>{
   if self.read_only(){return Err(Error::ReadOnly);}let mut index=self.books_index()?;
   if let Some(found)=index.entries.iter().find(|e|e.sha256==entry.sha256&&e.source_id==entry.source_id&&e.remote_id==entry.remote_id){return Ok(found.clone());}
   let stage=self.books_path().join(format!(".import-{}",random_hex_id()?));fs::create_dir_all(&stage)?;
   let final_dir=self.books_path().join(&entry.id);
   let commit=(||{let bytes=serde_json::to_vec(document).map_err(|_|Error::Seal)?;self.write_atomic(&stage.join("document.bin"),&self.sealer().seal(FileKind::Snapshot,&entry.id,&bytes)?)?;self.write_atomic(&stage.join("original.bin"),&self.sealer().seal(FileKind::Blob,&entry.id,original)?)?;fs::rename(&stage,&final_dir)?;index.entries.push(entry.clone());if let Err(error)=self.books_save_index(&index){let _=fs::remove_dir_all(&final_dir);return Err(error);}Ok(entry.clone())})();
   if stage.exists(){let _=fs::remove_dir_all(stage);}commit
 }
 pub fn books_remove(&self,id:&str)->Result<(),Error>{if !super::valid_id(id){return Err(Error::NotFound);}let mut index=self.books_index()?;index.entries.retain(|e|e.id!=id);self.books_save_index(&index)?;let dir=self.books_path().join(id);if dir.exists(){fs::remove_dir_all(dir)?;}Ok(())}
 pub fn books_original(&self,id:&str)->Result<Vec<u8>,Error>{let index=self.books_index()?;index.entries.iter().find(|e|e.id==id).ok_or(Error::NotFound)?.require_export()?;let bytes=fs::read(self.books_path().join(id).join("original.bin"))?;let (_,plain)=self.sealer().open(id,&bytes)?;Ok(plain)}
}
#[cfg(target_os="android")]
impl Notebook{pub fn books_credential(&self,id:&str,token:Option<&str>)->Result<Option<String>,Error>{if !super::valid_id(id)&&id!="notables"{return Err(Error::NotFound);}let path=self.books_path().join(format!("credential-{id}.bin"));let context=format!("books-credential:{id}");if let Some(token)=token{if self.read_only(){return Err(Error::ReadOnly);}if token.is_empty(){if path.exists(){fs::remove_file(path)?;}}else{self.write_atomic(&path,&self.sealer().seal(FileKind::Snapshot,&context,token.as_bytes())?)?;}return Ok(None);}match fs::read(path){Ok(bytes)=>{let(_,plain)=self.sealer().open(&context,&bytes)?;String::from_utf8(plain).map(Some).map_err(|_|Error::Damaged)},Err(e)if e.kind()==std::io::ErrorKind::NotFound=>Ok(None),Err(e)=>Err(e.into())}}}
