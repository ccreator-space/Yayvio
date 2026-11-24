import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { dataDir, openDb } from './db.js';
import { reconcile, type Reconciliation } from './reconciliation.js';
const file=process.argv[2];
if(!file)throw new Error('Usage: node dist/server/reconcile.js manifest.json [--check]');
const manifest=JSON.parse(readFileSync(file,'utf8')) as Reconciliation;
const check=process.argv.includes('--check');
const source=join(dataDir,'sponsor.db');
const raw=new Database(source,{readonly:true,fileMustExist:true});
if(raw.pragma('integrity_check',{simple:true})!=='ok')throw new Error('Source integrity check failed');
if(check && Number(raw.pragma('user_version',{simple:true}))<6)throw new Error('Upgrade the application schema before running reconciliation checks.');
if(!check){const backup=join(dataDir,'backups',`before-reconciliation-${Date.now()}.db`);mkdirSync(join(dataDir,'backups'),{recursive:true});await raw.backup(backup);const verified=new Database(backup,{readonly:true});if(verified.pragma('integrity_check',{simple:true})!=='ok')throw new Error('Backup failed');verified.close();console.log(`Backup: ${backup}`);}
raw.close();
const db=openDb(source,{createIfMissing:false});
let result:unknown;
if(check){const rollback=new Error('dry-run');try{db.transaction(()=>{result=reconcile(db,manifest);throw rollback;})();}catch(e){if(e!==rollback)throw e;}}else result=reconcile(db,manifest);
console.log(JSON.stringify({dry_run:check,result},null,2));db.close();
