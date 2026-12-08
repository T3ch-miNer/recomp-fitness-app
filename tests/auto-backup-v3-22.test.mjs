import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {autoBackupSettings,autoBackupDue,autoBackupName,backupsToDelete,writeAutoBackup,AUTO_PREFIX} from '../auto-backup.js';

test('settings default to weekly, on, keeping five',()=>{
 assert.deepEqual(autoBackupSettings(null),{enabled:true,frequency:'weekly',keep:5});
 assert.deepEqual(autoBackupSettings({enabled:false,frequency:'daily',keep:99}),{enabled:false,frequency:'daily',keep:20});
 assert.equal(autoBackupSettings({frequency:'hourly'}).frequency,'weekly');
});

test('due after the chosen gap, with an hour of slack',()=>{
 const now=Date.parse('2026-12-15T09:00:00Z');
 assert.equal(autoBackupDue(null,'weekly',now),true);
 assert.equal(autoBackupDue('2026-12-10T09:00:00Z','weekly',now),false);
 assert.equal(autoBackupDue('2026-12-08T09:30:00Z','weekly',now),true);
 assert.equal(autoBackupDue('2026-12-14T09:30:00Z','daily',now),true);
 assert.equal(autoBackupDue('2026-12-15T08:00:00Z','daily',now),false);
});

test('only our own old files are pruned, newest kept',()=>{
 const names=['notes.txt',`${AUTO_PREFIX}2026-12-01.json`,`${AUTO_PREFIX}2026-12-08.json`,`${AUTO_PREFIX}2026-11-24.json`,'recomp-backup-2026-12-01.json'];
 assert.deepEqual(backupsToDelete(names,2),[`${AUTO_PREFIX}2026-11-24.json`]);
 assert.equal(autoBackupName(new Date(2026,0,5)),`${AUTO_PREFIX}2026-01-05.json`);
});

test('writes to Documents/Recomp and deletes beyond the limit',async()=>{
 const files=new Map([[`Recomp/${AUTO_PREFIX}2026-11-01.json`,'x'],[`Recomp/${AUTO_PREFIX}2026-11-08.json`,'x']]);
 const fs={
  async writeFile({path,data,directory}){assert.equal(directory,'DOCUMENTS');files.set(path,data);return {uri:'file://'+path};},
  async readdir(){return {files:[...files.keys()].map(k=>({name:k.split('/').pop()}))};},
  async deleteFile({path}){files.delete(path);}
 };
 const r=await writeAutoBackup(fs,'{"format":"recomp-backup-v2"}',{now:new Date(2026,11,8),keep:2});
 assert.equal(r.path,`Documents/Recomp/${AUTO_PREFIX}2026-12-08.json`);
 assert.deepEqual([...files.keys()].sort(),[`Recomp/${AUTO_PREFIX}2026-11-08.json`,`Recomp/${AUTO_PREFIX}2026-12-08.json`]);
 await assert.rejects(()=>writeAutoBackup(null,'x'));
});

test('the app runs it quietly on the APK and reminds on the website',()=>{
 const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/runAutoBackup\(\)\.catch/);
 assert.match(app,/case 'auto-backup-now'/);assert.match(app,/case 'auto-backup-toggle'/);
 assert.match(app,/webBackupDue\(\)\?/);
 assert.match(readFileSync(new URL('../sw.js',import.meta.url),'utf8'),/auto-backup\.js/);
});

test('v3.24 Google Drive: narrow scope, native upload, one copy per day, pruning, and UI',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const kt=read('android-health-connect/RecompDrivePlugin.kt');
 assert.match(kt,/auth\/drive\.file"/);assert.doesNotMatch(kt,/auth\/drive"\)/,'never the full-Drive scope');
 for(const m of ['fun connect','fun upload','fun status','fun disconnect','uploadType=multipart','Recomp backups','"DELETE"','orderBy=name desc'])assert.ok(kt.includes(m),m);
 const script=read('scripts/integrate-android-native.py');
 assert.ok(script.includes('RecompDrivePlugin.kt'));assert.ok(script.includes('play-services-auth'));
 assert.match(read('android-src/MainActivity.java'),/registerPlugin\(RecompDrivePlugin\.class\)/);
 const app=read('app.js');
 assert.match(app,/case 'drive-connect'/);assert.match(app,/case 'drive-disconnect'/);
 assert.match(app,/uploadToDrive\(text,\{interactive:manual\}\)/);
 assert.match(app,/It never reads the rest of your Drive/);
});
