// Recomp automatic backups (v3.22). The APK quietly writes a backup file to
// Documents/Recomp on the phone, which survives an uninstall, and keeps the
// newest few. Browsers can't save files silently, so the website only reminds.
// The file is the same recomp-backup format that "Restore a backup" reads.

export const AUTO_FOLDER='Recomp';
export const AUTO_PREFIX='recomp-auto-backup-';
export const FREQUENCIES=Object.freeze({daily:1,weekly:7});
export const DEFAULT_AUTO_BACKUP=Object.freeze({enabled:true,frequency:'weekly',keep:5});

export function autoBackupSettings(value){
 const v=value&&typeof value==='object'?value:{};
 return {
  enabled:v.enabled!==false,
  frequency:FREQUENCIES[v.frequency]?v.frequency:DEFAULT_AUTO_BACKUP.frequency,
  keep:Math.min(20,Math.max(1,Math.round(Number(v.keep)||DEFAULT_AUTO_BACKUP.keep)))
 };
}

// Due once the chosen number of days has passed since the last good backup.
export function autoBackupDue(lastAt,frequency='weekly',now=Date.now()){
 if(!lastAt)return true;
 const days=FREQUENCIES[frequency]||7;
 const last=new Date(lastAt).getTime();
 if(!Number.isFinite(last))return true;
 return now-last>=days*86400000-60*60*1000; // an hour of slack so a morning habit isn't missed
}

const pad=v=>String(v).padStart(2,'0');
export function autoBackupName(now=new Date()){
 const d=new Date(now);
 return `${AUTO_PREFIX}${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}.json`;
}

// Our own backup files beyond the newest `keep`. Names sort by date.
export function backupsToDelete(names=[],keep=5){
 const ours=names.filter(n=>typeof n==='string'&&n.startsWith(AUTO_PREFIX)&&n.endsWith('.json')).sort().reverse();
 return ours.slice(Math.max(1,keep));
}

// Writes one backup through the Capacitor Filesystem plugin and prunes old
// copies. Returns {path, kept}. Throws if the phone refuses the write.
export async function writeAutoBackup(Filesystem,text,{now=new Date(),keep=5}={}){
 if(!Filesystem?.writeFile)throw Error('File saving is not available here.');
 try{
  const perm=await Filesystem.checkPermissions?.();
  if(perm&&perm.publicStorage&&perm.publicStorage!=='granted')await Filesystem.requestPermissions?.();
 }catch{/* Android 11+ needs no permission for the app's own files */}
 const name=autoBackupName(now),path=`${AUTO_FOLDER}/${name}`;
 await Filesystem.writeFile({path,data:text,directory:'DOCUMENTS',encoding:'utf8',recursive:true});
 let kept=1;
 try{
  const list=await Filesystem.readdir({path:AUTO_FOLDER,directory:'DOCUMENTS'});
  const names=(list?.files||[]).map(f=>typeof f==='string'?f:f?.name).filter(Boolean);
  const old=backupsToDelete(names,keep);
  for(const n of old){try{await Filesystem.deleteFile({path:`${AUTO_FOLDER}/${n}`,directory:'DOCUMENTS'});}catch{/* leave it */}}
  kept=names.filter(n=>n.startsWith(AUTO_PREFIX)).length-old.length;
 }catch{/* listing is optional */}
 return {path:`Documents/${path}`,kept};
}
