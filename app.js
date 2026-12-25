import {get,put,getPhoto,putPhoto,deletePhoto,getAllPhotos,clearAllLocalRecords} from './db.js';
import {FTS_WORKOUTS} from './fts-workouts.js';
import {FTS_WORKOUTS_5_TO_15,mergeFtsWorkoutExpansion} from './fts-workouts-5-15.js';
import {FTS_WORKOUTS_16_TO_41,mergeFtsFinalWorkouts,mergeFtsReviewedWorkouts} from './fts-workouts-16-41.js';
import {renderExerciseDemonstration} from './exercise-demonstration.js';
import {exercisePicture} from './exercise-picture.js';
import {hydrateExerciseArt,ART_CREDIT} from './exercise-art.js';
import {renderHeatmap,monthRecap,renderMonthRecap,drawRecapCard,monthKey as recapKey,shiftMonthKey} from './training-insights.js';
import {importWorkouts} from './workout-import.js';
import {KIT,defaultPlaces,activeKit,missingKit,kitAlternatives} from './equipment.js';
import {createWearSync,buildWearState,addHeartRate,heartRateSummary,liveHeartRate,currentStep} from './wear-bridge.js';
import {createWorkoutBackGuard} from './workout-back.js';
import {createPageHistory} from './page-history.js';
import {helpIntroHtml} from './onboarding-help.js';
import {createWorkoutNotifier,workoutNotificationSpec,readPermissionStatus,stepsFor,requestPermission,openPermissionSetup,permissionSetupDone,permissionIcon} from './native-setup.js';
import {autoBackupSettings,autoBackupDue,writeAutoBackup,autoBackupName,FREQUENCIES} from './auto-backup.js';
import {recentFoods,sameAsYesterday,copyEntry,suggestFoods,makeSavedMeal,savedMealTotals} from './food-shortcuts.js';
import {getGiantGroups,isRoundDone,pickGiantCursor,nextIncompleteStep} from './giant-sets.js';
import {renderGiantSetView,groupBreakCard,holdSecondsFor,holdRemainingMs} from './giant-set-view.js';
import {renderMuscleFocus,renderMuscleFocusLink} from './muscle-focus.js';
import {nextBackStep,createPageTrail} from './back-navigation.js';
import {moodSeries,workoutWeeks,weekStreak,screenWeek,weeklyInsight,moodCard,trainingCard,phoneCard} from './you-insights.js';
import {renderCalendar,renderDayDetail,dayOverview,dayMarks,cleanNote,shiftMonth,monthKey} from './you-calendar.js';
import {MEASURES,measurementsPanel,measureWizard,measurementFromWizard,photosPanel,PHOTO_ANGLES} from './body-progress.js';
import {cleanReminders,renderReminderSettings,readReminderForm,applyReminders,nativeRemindersAvailable,reminderSummary,exactAlarmStatus,openExactAlarmSettings,onReminderTap,dueNow} from './reminders.js';
import {reopenCompletedWorkout,saveSessionDetails} from './workout-recovery.js';
import {nextScrollChromeState} from './scroll-chrome.js';
import {warmupView,WARMUP_VIDEO_ID} from './warmup.js';
import {orderedWorkoutPlans,workoutHistoryHtml,foodHistoryHtml} from './history-view.js';
import {renderWorkoutList,planMethod,lastDoneText} from './workout-list.js';
import {nextAvailableGroup,listCustomGiantSets,saveCustomGiantSet,removeCustomGiantSet} from './custom-giant-sets.js';
import {confirmationHtml} from './confirmation-dialog.js';
import * as cloud from './cloud.js';
import {openNutrition,mealForHour} from './nutrition-v2.js';
import {FOOD_ITEMS,FOOD_COUNT,findFood,searchFoods,nutrientsForGrams,applyOnlineFoodCatalogue} from './food-db.js';
import {loadCachedOnlineCatalogue,refreshOnlineCatalogue,validateOnlineCatalogue} from './online-catalogue.js';
import {openMealPlanner} from './meal-planner.js';
import {nativeHealthAvailable,readHealthConnectDay,mergeDailyActivity,describeHealthSources,readHealthExtras,mergeHealthWeights,mergeSleepNights} from './health-connect.js';
import {renderYouPage,isNativeWellbeingAvailable,getYouData,habitStreak,setYouHabit,addYouHabit,removeYouHabit,readAndroidWellbeingDay,rememberDeviceDay,openUsageSettings,clearDeviceDays,getYouRaw,replaceYouData,moveYouWidget,toggleYouWidget} from './you-page.js';
import {buildBackup,readBackup,readPortableSettings,writePortableSettings,summariseBackup,describeBackup,workoutsCsv,foodCsv,weightsCsv,saveTextFiles,backupAge,nativeFileSharing} from './backup.js';
import {runMotion,refreshMotionClock,motionBundleReady} from './motion-bridge.js';
import {FIRST_RUN_KEY,shouldOfferFirstRun,showFirstRunWelcome} from './first-run.js';
import {showFitnessModeSelection,FITNESS_MODES} from './fitness-mode.js';
import {showPersonalJourney,JOURNEY_MEASUREMENTS} from './personal-journey.js';
import {showBasicOnboarding} from './basic-onboarding.js';
import {generateBasicProgramme} from './basic-programmes.js';
import {PERSONAL_PLAN_FORMAT,validateFitnessProfile,buildPersonalPlanningPrompt,parsePersonalPlan,previewPersonalPlan} from './personal-plan.js';
import {SUPPLEMENTAL_RECIPE_ESTIMATES} from './popular-foods.js';
import {showDailyTargetsSetup,shouldShowDailyTargetsSetup} from './daily-targets-onboarding.js';
import {showDailyTaskPrompt,shouldAskForDailyTasks,dailyTaskRecord,makeTodaysTasks} from './daily-task-prompt.js';
import {getClerkKey,isClerkLoginAvailable,isClerkDevelopmentMode,getClerkAccount,loadClerk,restoreNativeClerkAccount,openClerkSignIn,clerkSignOut,saveClerkKey} from './clerk-auth.js';
import {readGoalDraft,validateGoalDraft} from './goal-draft.js';
import {initPremiumTouches,wasHeld,setDynamicLabel} from './premium-touches.js';
import {normalisePalette,paletteById,rememberPalette,paletteSettingsHtml,storedPalette} from './palettes.js';
import {weeklyCheckin,renderCheckin,shouldShowCheckin,checkinKey} from './weekly-checkin.js';
import {personalBests,personalBestBadge} from './rewards.js';
import {suggestNext,setsToChange} from './progression.js';
import {prepareRestAlerts,scheduleRestAlert,cancelRestAlert} from './rest-alert.js';
import {hidesWeight} from './bodyweight.js';
import {weeklyMusclesHtml} from './weekly-muscles.js';
import {sleepCardHtml,enableSleepDial,cleanPlan,clock as sleepClock} from './sleep-card.js';
import {renderHomeBlocks,homeLayoutEditor,moveHomeWidget,toggleHomeWidget,setHomeOrder,enableHomeDrag} from './home-layout.js';
import {REST_SOUNDS,validRestSound,playRestSound,playTick} from './rest-sounds.js';

const $ = s => document.querySelector(s);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const n = (v,otherwise=0) => Number.isFinite(Number(v)) ? Number(v) : otherwise;
const uid = () => (crypto.randomUUID?.() || (Date.now()+'-'+Math.random().toString(36).slice(2)));
const escapeHtml = t => String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateDisplay = date => new Date(date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const num = x => Math.round(n(x)).toLocaleString('en-GB');
const svg = (name,cls='icon') => `<svg class="${cls}" aria-hidden="true"><use href="#ico-${name}"></use></svg>`;
const svgSymbols = `<svg xmlns="http://www.w3.org/2000/svg" style="display:none"><defs>
<symbol id="ico-user" viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2c0-4 3-7 8-7s8 3 8 7v2"/></symbol>
<symbol id="ico-home" viewBox="0 0 24 24"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-9h6v9"/></symbol>
<symbol id="ico-dumbbell" viewBox="0 0 24 24"><path d="M6.5 6.5 17.5 17.5M3 8l5-5M16 21l5-5M2 11l9-9M13 22l9-9"/></symbol>
<symbol id="ico-food" viewBox="0 0 24 24"><path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M19 21V3c-4 3-5 8-5 12h5"/></symbol>
<symbol id="ico-chart" viewBox="0 0 24 24"><path d="M3 3v18h18M7 16v-4M12 16V7M17 16V10"/></symbol>
<symbol id="ico-water" viewBox="0 0 24 24"><path d="M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13z"/><path d="M9 16a3 3 0 0 0 3 3"/></symbol>
<symbol id="ico-flame" viewBox="0 0 24 24"><path d="M12 22a8 8 0 0 0 8-8c0-4-3-6-5-10 0 4-2 5-3 6C11 7 10 6 9 4 9 9 4 11 4 15a8 8 0 0 0 8 7z"/><path d="M12 22a4 4 0 0 0 4-4c0-2-2-4-4-6-1 3-4 4-4 6a4 4 0 0 0 4 4z"/></symbol>
<symbol id="ico-bolt" viewBox="0 0 24 24"><path d="M13.5 2 5 13h6.5l-1 9L20 10h-7L13.5 2z"/></symbol>
	<symbol id="ico-walk" viewBox="0 0 24 24"><circle cx="13" cy="4" r="2"/><path d="m8 22 2-7 2-4-4-2-3 5M12 11l4 3 4 1M9 7l3 4 1 5 4 6"/></symbol>
<symbol id="ico-protein" viewBox="0 0 24 24"><path d="M15.8 3.2c3.8-.1 6.2 2.7 5.7 6.5-.5 3.3-3.2 6.3-7.2 7.7L9 19l-4-4.1 1.8-5.3c1.5-4 4.7-6.2 9-6.4z"/><path d="M6 15 3.7 17.3a2.1 2.1 0 1 0 3 3l2.4-2.4"/><path d="M3.7 17.3a2.1 2.1 0 0 0-2.2 3 2.2 2.2 0 0 0 3 .5"/></symbol>
<symbol id="ico-timer" viewBox="0 0 24 24"><circle cx="12" cy="13" r="9"/><path d="M12 8v5l4 3M9 2h6"/></symbol>
<symbol id="ico-plus" viewBox="0 0 24 24"><path d="M12 4v16M4 12h16"/></symbol>
<symbol id="ico-check" viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></symbol>
<symbol id="ico-x" viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></symbol>
<symbol id="ico-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></symbol>
<symbol id="ico-settings" viewBox="0 0 24 24"><path d="M10 2h4l.6 2.6 2.1.9L19 4.1l2.8 2.8-1.5 2.3.9 2.2 2.6.6v4l-2.6.6-.9 2.1 1.5 2.3-2.8 2.8-2.3-1.5-2.1.9-.6 2.6h-4l-.6-2.6-2.1-.9-2.3 1.5-2.8-2.8 1.5-2.3-.9-2.1L.2 16v-4l2.6-.6.9-2.2-1.5-2.3L5 4.1l2.3 1.4 2.1-.9z" transform="translate(1.8 1.8) scale(.85)"/><circle cx="12" cy="12" r="3.3"/></symbol>
<symbol id="ico-camera" viewBox="0 0 24 24"><path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/></symbol>
<symbol id="ico-bell" viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 22h4"/></symbol>
<symbol id="ico-cloud" viewBox="0 0 24 24"><path d="M6 19a5 5 0 0 1-1-10 8 8 0 0 1 15 3 4 4 0 0 1-1 7z"/></symbol>
<symbol id="ico-history" viewBox="0 0 24 24"><path d="M3 9V3h6M3 9a9 9 0 1 1 0 6M12 7v6l4 2"/></symbol>
<symbol id="ico-pencil" viewBox="0 0 24 24"><path d="m3 17 11-11 4 4L7 21H3zM13 7l4 4M16 4l2-2 4 4-2 2"/></symbol>
<symbol id="ico-minimise" viewBox="0 0 24 24"><path d="m4 8 8 8 8-8"/></symbol>
<symbol id="ico-arrow" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7"/></symbol>
<symbol id="ico-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/></symbol>
<symbol id="ico-download" viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></symbol>
<symbol id="ico-play" viewBox="0 0 24 24"><path d="m7 4 13 8L7 20z"/></symbol>
<symbol id="ico-pause" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></symbol>
<symbol id="ico-stop" viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2"/></symbol>
<symbol id="ico-trash" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v7M14 11v7"/></symbol>
<symbol id="ico-refresh" viewBox="0 0 24 24"><path d="M20 6v6h-6M4 18v-6h6"/><path d="M6 9a7 7 0 0 1 12-2l2 5M4 12l2 5a7 7 0 0 0 12-2"/></symbol>
<symbol id="ico-scale" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3.5"/><path d="M8.5 11a3.5 3.5 0 0 1 7 0M12 11l1.4-1.8"/></symbol>
<symbol id="ico-tape" viewBox="0 0 24 24"><path d="M3 8h18v8H3z"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/></symbol>
<symbol id="ico-edit" viewBox="0 0 24 24"><path d="m4 17 12-12 3 3L7 20H4z"/></symbol>
<symbol id="ico-swap" viewBox="0 0 24 24"><path d="M4 7h16m-5-4 5 4-5 4M20 17H4m5-4-5 4 5 4"/></symbol>
<symbol id="ico-calendar" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6M17 2v6M3 10h18"/></symbol>
<symbol id="ico-moon" viewBox="0 0 24 24"><path d="M20.6 15.1A8.5 8.5 0 0 1 8.9 3.4a8.6 8.6 0 1 0 11.7 11.7z"/></symbol>
<symbol id="ico-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></symbol>
<symbol id="ico-volume" viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9a5 5 0 0 1 0 6M20 6a9 9 0 0 1 0 12"/></symbol>
<symbol id="ico-search" viewBox="0 0 24 24"><circle cx="10.7" cy="10.7" r="6.7"/><path d="m15.8 15.8 5.2 5.2"/></symbol>
<symbol id="ico-barcode" viewBox="0 0 24 24"><path d="M3 6V3h3m12 0h3v3M3 18v3h3m12 0h3v-3M6 8v8m3-8v8m2-8v8m3-8v8m2-8v8m2-8v8"/></symbol>
</defs></svg>`;
// Each plan can remember individual set values from its last completed session.
// Saved-set data is optional, keeping the original seven-element template format compatible.
const mkEx = (id,name,sets,reps,weight,rest,alts=[],savedSets=[])=>({id,name,
 sets:Array.from({length:sets},(_,i)=>({id:uid(),kg:n(savedSets?.[i]?.kg,weight),
  reps:n(savedSets?.[i]?.reps,reps),done:false,
  manualKg:i>0&&savedSets?.[i]?.kg!=null&&n(savedSets[i].kg)!==n(savedSets[0]?.kg,weight)})),restSeconds:rest,alts,targetReps:n(reps)});
function buildWorkoutExercises(template){
 // Existing v1.8 history can prefill v1.9 without altering older records.
 const previous=(state.workoutHistory||[]).slice().reverse().find(h=>h.name===template.name);
 return template.items.map(item=>{
  const fromHistory=previous?.exercises?.find(e=>e.id===item[0]&&e.name===item[1]);
  const sets=Array.isArray(item[7])?item[7]:fromHistory?.sets?.map(set=>({kg:n(set.kg),reps:n(set.reps)}));
  return {...mkEx(...item.slice(0,7),sets),notes:item[8]||'',targetLabel:item[9]||'',unit:item[10]||'reps',ref:item[11]||'',group:item[12]||''};
 });
}
function rememberWorkoutSets(session){
 const template=state.templates.find(t=>t.id===session.templateId);
 if(!template)return;
 for(const exercise of session.exercises){
  const item=template.items.find(x=>x[0]===exercise.id&&x[1]===exercise.name);
  if(!item)continue; // Never carry a swapped exercise's weights into a different movement.
  const previous=Array.isArray(item[7])?item[7]:[];
  item[7]=exercise.sets.map((set,i)=>set.done?
   {kg:Math.max(0,n(set.kg)),reps:Math.max(0,n(set.reps))}:
   (previous[i]||{kg:n(item[4]),reps:n(item[3])}));
 }
}

const TEMPLATES = [
 {id:'A',name:'Full Body A',subtitle:'Foundation · 6 exercises',items:[['legpress','Leg Press',3,10,0,120,['Goblet Squat','Smith Machine Squat','Bulgarian Split Squat']],['chestpress','Machine Chest Press',3,10,0,120,['Dumbbell Bench Press','Push-ups','Barbell Bench Press']],['row','Seated Cable Row',3,10,0,90,['One-arm Dumbbell Row','Chest-supported Row']],['rdl','Dumbbell Romanian Deadlift',2,10,0,120,['Barbell Romanian Deadlift','Lying Leg Curl']],['lateral','Dumbbell Lateral Raise',2,12,0,60,['Cable Lateral Raise','Machine Lateral Raise']],['plank','Plank',2,40,0,60,['Dead Bug','Pallof Press']]]},
 {id:'B',name:'Full Body B',subtitle:'Build · 7 exercises',items:[['goblet','Goblet Squat',3,10,0,120,['Leg Press','Smith Machine Squat']],['incline','Incline Dumbbell Press',3,10,0,120,['Incline Chest Press Machine','Push-ups']],['pulldown','Lat Pulldown',3,10,0,90,['Assisted Pull-up','Band Pulldown']],['curl','Seated Leg Curl',2,12,0,90,['Lying Leg Curl','Romanian Deadlift']],['shoulders','Machine Shoulder Press',2,10,0,90,['Seated Dumbbell Press','Landmine Press']],['biceps','Dumbbell Biceps Curl',2,12,0,60,['Cable Curl','EZ-bar Curl']],['triceps','Cable Triceps Pushdown',2,12,0,60,['Overhead Dumbbell Extension','Close-grip Push-ups']]]}
];
// An independent quick-reference, never used for calorie or macro calculations.
const DEFAULT_MEAL_GUIDE = [
 {id:'guide-breakfast',group:'Breakfast',label:'Eggs & toast',description:'2 eggs + 1 slice of toast'},
 {id:'guide-carbs',group:'Lunch & Dinner',label:'Carbs',description:'2 rotis or 150 g cooked rice or 150 g cooked pasta'},
 {id:'guide-protein',group:'Lunch & Dinner',label:'Protein foods',description:'170 g meat or 90 g paneer/beans'},
 {id:'guide-veg',group:'Lunch & Dinner',label:'Vegetables',description:'170–200 g sautéed vegetables or sabji'}
];
function mealGuideItems(){
 if(!Array.isArray(state.mealGuideItems))state.mealGuideItems=structuredClone(DEFAULT_MEAL_GUIDE);
 return state.mealGuideItems;
}
const INITIAL = () => ({
 version:1, fitnessMode:null,fitnessProfile:null,basicProfile:null,basicProgramme:null,basicOnboardingPending:false,personalMeals:[],personalPlanActive:false, dailyTargetsOnboarded:false, goals:{calories:2200,protein:150,carbs:250,fat:65,fibre:30,water:2500,steps:8000},
 waterPresets:[150,250,500],waterDefault:250,preferences:{haptics:true,waterSound:true,appSounds:true},
 tasks:[{id:'protein',label:'Reach protein target',auto:'protein'},{id:'walk',label:'Reach step goal',auto:'steps'},{id:'water',label:'Reach water goal',auto:'water'},{id:'training',label:'Complete planned workout',auto:'workout'}],
 taskChecks:{},dailyTasks:[],dailyTaskPlanning:null, mealGuideItems:structuredClone(DEFAULT_MEAL_GUIDE), food:[],savedMeals:[],water:[],activity:[],weights:[],
 measurements:[],
 photos:[],workoutHistory:[],dayNotes:{},reminders:cleanReminders(),session:null,templates:structuredClone([...FTS_WORKOUTS,...FTS_WORKOUTS_5_TO_15,...FTS_WORKOUTS_16_TO_41]),ftsWorkoutImportVersion:5,
 lastTab:'home',lastBodyPanel:'measurements',lastNutritionPanel:'diary',dirty:false,lastSync:null
});
let confirmation=null,workoutBackGuard=null,pageHistory=null;
let musclePage=false,nativeBack=false;const pageTrail=createPageTrail();
let youMonth=null,youSelected=null,youPhotoLoad=null,lastWellbeingRefresh=0; // View-only calendar position.
let exactAlarm='granted',lastReminderMinute='';
let workoutMotion=null,lastWorkoutPct=null; // One-shot motion after the next render.
let photoPicked=[],photoComparing=false,photoAngle='Front',photoShowMeasures=false; // Body photo compare, view-only.
let fanOpen=false; // Floating quick-add menu on Body and Nutrition.
let noteSavedFor=null; // Day whose note button shows ✓ Saved until the note changes.
let youDayOpen=false; // You calendar: true while a day's details are open.
let state,tab='home',modal=null,restSheet=false,exerciseOpen=null,foodMeal='Breakfast',bodyPanel='measurements',nutritionPanel='diary',chartPeriod=4,appMode='normal';
let lastMotionPage=null;
let clerkSignInBusy=false,clerkSignInError='',nativeAuthRefreshing=false;
let settingsCloudOpen=false;
let personalImportReview=null;
let goalDraft=null; // In-progress targets, never committed until Save goals.
let photoUrls=new Map(),currentTimerText=0,restAlertedFor=null,restTickedFor=null,waterCelebration=null,stepRefresh=false,stepRefreshInfo=false;
let taskActionsId=null,taskHoldTimer=null,taskHoldPoint=null,suppressTaskClickUntil=0,swipeGesture=null;
let wasAllTasksComplete=false,taskCelebration=null;
let planActionsId=null,planHoldTimer=null,planHoldPoint=null;
// v3.25 Workouts list: search text, body-part filter and the expanded row.
let planQuery='',planFilter='all',planExpandedId=null;
let mealGuideActionsId=null,mealGuideHoldTimer=null,mealGuideHoldPoint=null;
let guideStream=null,guideView='Front',guideDate=today(),compareView='Front';
let foodMenuOpen=false;
let historyPanel=null; // View-only navigation, never written to fitness records.
let onlineCatalog={foods:[],workouts:[],exercises:[]},onlineStatus='Connecting',onlineError='',onlineBusy=false;
// Transient camera/photo state. Food photographs are never written to IndexedDB or uploaded.
let barcodeStream=null,barcodeFrame=0,barcodeBusy=false,barcodeLastRead=0;
let foodPhotoUrl=null,photoMealItems=[],photoSearchQuery='';
const MEALS=['Breakfast','Lunch','Dinner','Snack'];
function releaseFoodPhoto(){if(foodPhotoUrl){URL.revokeObjectURL(foodPhotoUrl);foodPhotoUrl=null;}photoMealItems=[];photoSearchQuery='';}
async function stopBarcodeCamera(){if(barcodeFrame){cancelAnimationFrame(barcodeFrame);barcodeFrame=0;}if(barcodeStream){barcodeStream.getTracks().forEach(t=>t.stop());barcodeStream=null;}const video=document.getElementById('barcode-video');if(video)video.srcObject=null;}
async function leaveFoodModal(){if(modal?.type==='barcode')await stopBarcodeCamera();if(modal?.type==='food-photo')releaseFoodPhoto();}
function normaliseBarcode(code){const value=String(code||'').trim();if(!/^\d{8,14}$/.test(value))throw new Error('Enter a barcode of 8–14 digits');return value;}
function validateOpenFoodProduct(data,code){
 const prod=data?.product;
 if(data?.status!==1)throw new Error('No product found. You can enter this food manually.');
 if(!prod||typeof prod!=='object')throw new Error('Product not found');
 const nutr=prod.nutriments||{};
 const read=key=>{const v=Number(nutr[key]);return nutr[key]==null||!Number.isFinite(v)||v<0||v>100000?null:v;};
 let calories=read('energy-kcal_100g');
 if(calories==null)calories=read('energy-kcal');
 if(calories==null){const kJ=read('energy-kj_100g')??read('energy_100g');if(kJ!=null)calories=Math.round(kJ/4.184*10)/10;}
 if(calories==null)throw new Error('This product has no per-100 g energy information. Use manual entry.');
 const rawName=String(prod.product_name_de||prod.product_name||prod.product_name_en||prod.generic_name_de||'').trim();
 if(!rawName)throw new Error('Product name is missing. Use manual entry.');
 const name=rawName.slice(0,100),brand=String(prod.brands||'').slice(0,75);
 // Retailer names are reported only when listed in the community record.
 const stores=String(prod.stores||'').split(',').map(x=>x.trim()).filter(Boolean).slice(0,5).join(', ').slice(0,140);
 const missing=['protein','carbs','fat','fibre'].filter(k=>({protein:read('proteins_100g'),carbs:read('carbohydrates_100g'),fat:read('fat_100g'),fibre:read('fiber_100g')})[k]===null);
 const numbers={calories,protein:read('proteins_100g'),carbs:read('carbohydrates_100g'),fat:read('fat_100g'),fibre:read('fiber_100g')};
 return {code,name,brand,stores,source:'Open Food Facts',per100:numbers,missing,quantity:String(prod.quantity||'').slice(0,60),defaultGrams:100,cached:false};
}
async function lookupBarcode(raw){
 const code=normaliseBarcode(raw);
 const cached=await get('barcode-cache-'+code).catch(()=>null);
 if(!navigator.onLine){if(cached?.product)return {...cached.product,cached:true};throw new Error('Offline: this barcode has not been looked up before.');}
 if(cached?.product && Date.now()-cached.savedAt<30*86400000)return {...cached.product,cached:true};
 let response;
 try{response=await fetch('https://world.openfoodfacts.org/api/v2/product/'+encodeURIComponent(code)+'.json?fields=code,product_name_de,product_name,product_name_en,generic_name_de,brands,quantity,nutriments,stores&lc=de&cc=de',{
  signal:AbortSignal.timeout(15000),cache:'no-store'
 });}catch(error){if(cached?.product)return {...cached.product,cached:true};throw new Error('Lookup unavailable. Check your connection or enter this food manually.');}
 if(!response.ok){if(cached?.product)return {...cached.product,cached:true};throw new Error(response.status===429?'Food database is busy. Please wait and try again.':'Food database unavailable ('+response.status+').');}
 const product=validateOpenFoodProduct(await response.json(),code);
 await put('barcode-cache-'+code,{product,savedAt:Date.now()});
 return product;
}
async function resolveBarcode(code){
 if(barcodeBusy)return;
 barcodeBusy=true;
 const status=document.getElementById('barcode-status');if(status)status.textContent='Looking up packaged food…';
 try{
  const product=await lookupBarcode(code);
  await stopBarcodeCamera();modal={type:'barcode-portion',product,meal:foodMeal,grams:100};render();
 }catch(error){if(status)status.textContent=error.message;notify(error.message);}
 finally{barcodeBusy=false;}
}
async function startBarcodeCamera(){
 if(!('BarcodeDetector' in window)){notify('Camera barcode recognition is unavailable here. Enter the code manually.');return;}
 if(!navigator.mediaDevices?.getUserMedia){notify('Camera unavailable. Enter the barcode manually.');return;}
 await stopBarcodeCamera();
 const video=document.getElementById('barcode-video');if(!video)return;
 try{
  const detector=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']});
  barcodeStream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280}}});
  video.srcObject=barcodeStream;await video.play();
  const status=document.getElementById('barcode-status');if(status)status.textContent='Point the camera at a barcode. Scanning stays on your phone.';
  const loop=async(t)=>{
   if(!barcodeStream||modal?.type!=='barcode')return;
   if(t-barcodeLastRead>650&&!barcodeBusy&&video.readyState>=2){barcodeLastRead=t;
    try{const found=await detector.detect(video);const code=found.map(x=>x.rawValue).find(x=>/^\d{8,14}$/.test(x));if(code){await resolveBarcode(code);return;}}catch(err){console.debug('Frame scan unavailable',err);}
   }
   if(barcodeStream&&modal?.type==='barcode')barcodeFrame=requestAnimationFrame(loop);
  };
  barcodeFrame=requestAnimationFrame(loop);
 }catch(err){await stopBarcodeCamera();notify('Camera unavailable. You can still enter the barcode manually.');}
}
function barcodeView(){return modalShell('Scan a barcode',`<p class="food-search-intro">Packaged products from <b>Open Food Facts</b>. Recognition happens on your device, then only the barcode is sent for lookup.</p><video id="barcode-video" class="food-barcode-video" autoplay muted playsinline aria-label="Barcode camera preview"></video><button type="button" class="btn block" data-action="barcode-camera">${svg('camera','tiny-icon')} Start camera scanner</button><p id="barcode-status" class="hint" role="status">Use the camera if supported, or type the product barcode.</p><form id="form-barcode-lookup"><div class="field"><label class="label" for="barcode-input">Barcode (8–14 digits)</label><input class="input" id="barcode-input" name="barcode" inputmode="numeric" autocomplete="off" pattern="[0-9]{8,14}" maxlength="14" placeholder="e.g. 3017620422003" required/></div><button class="btn primary block" type="submit">Find packaged food</button></form><p class="hint">Free community database. Some products or nutrition fields may be missing. Requires internet for a new barcode; previously looked-up products are cached on this device. <a href="https://world.openfoodfacts.org/" target="_blank" rel="noopener noreferrer">Open Food Facts</a> · ODbL.</p><button class="btn block" data-action="manual-food">Enter product manually</button>`);}
function barcodePortionView(){
 const item=modal.product,grams=n(modal.grams,100),meal=modal.meal||foodMeal;
 const vals=barcodeNutrients(item,grams),missing=item.missing;
 return modalShell('Review packaged food',`<form id="form-barcode-food"><div class="food-picked"><span class="eyebrow">OPEN FOOD FACTS · BARCODE ${escapeHtml(item.code)}</span><h3>${escapeHtml(item.name)}</h3><p class="hint">${escapeHtml(item.brand||'Community-submitted product')} · ${item.cached?'Saved lookup':'Live lookup'}${item.stores?' · Shops listed: '+escapeHtml(item.stores):''}</p></div><div class="field"><label class="label" for="barcode-grams">Quantity eaten (grams / ml)</label><input class="input" id="barcode-grams" type="number" name="grams" inputmode="decimal" step="1" min="1" max="5000" value="${grams}" required/></div><div class="field"><label class="label" for="barcode-meal">Add to</label><select class="input" name="meal" id="barcode-meal">${MEALS.map(m=>`<option ${m===meal?'selected':''}>${m}</option>`).join('')}</select></div><div class="field"><label class="label" for="barcode-date">Date</label><input class="input" id="barcode-date" type="date" name="date" value="${today()}" required/></div><div id="barcode-macros" class="food-preview-macros">${barcodePreview(item,vals)}</div><p class="hint">${missing.length?'Some macros are missing and shown as “—”. Edit missing values here before saving.':'Review package values and serving units before saving.'} Community records may contain errors.</p>${missing.map(k=>`<div class="field"><label class="label">${escapeHtml(k)} (g, total for selected portion)</label><input class="input barcode-missing-field" data-nutrient="${k==='proteins'?'protein':k==='carbohydrates'?'carbs':k==='fiber'?'fibre':k}" type="number" inputmode="decimal" min="0" max="5000" step="0.1" placeholder="Please enter from the label" required/></div>`).join('')}<button type="submit" class="btn primary block">Add to food diary</button></form>`);
}
function barcodeNutrients(item,grams){const vals={};for(const k of ['calories','protein','carbs','fat','fibre'])vals[k]=item.per100[k]==null?null:Math.round(item.per100[k]*grams/10)/10;return vals;}
function barcodePreview(item,vals){const display={...vals};for(const k of Object.keys(display))if(display[k]===null)display[k]='—';return `<div class="food-calorie-head"><span>Energy from label</span><b>${num(vals.calories)} <small>kcal</small></b></div><div class="food-macro-grid">${[['protein','Protein'],['carbs','Carbs'],['fat','Fat'],['fibre','Fibre']].map(([k,name])=>`<div><b>${vals[k]==null?'—':n(vals[k]).toFixed(1)+' g'}</b><span>${name}</span></div>`).join('')}</div>`;}
function photoMealView(){
 const matches=searchFoods(photoSearchQuery,8);
 const names=photoMealItems.map(x=>findFood(x.foodId)).filter(Boolean);
 const totals={calories:0,protein:0,carbs:0,fat:0,fibre:0};
 for(const item of photoMealItems){const food=findFood(item.foodId);if(!food)continue;const v=nutrientsForGrams(food,Math.max(1,n(item.grams,100)));for(const k of Object.keys(totals))totals[k]+=v[k];}
 return modalShell('Photo-assisted meal',`<p class="food-search-intro">Your photo stays on your phone. Select each food and enter its cooked weight. For experimental on-device suggestions, open Photo meal from the + Food menu.</p><div class="field"><label class="label" for="food-photo-input">Take or choose a meal photograph (optional)</label><input id="food-photo-input" class="input" type="file" accept="image/*" capture="environment"/></div><div class="meal-photo-preview" id="meal-photo-preview">${foodPhotoUrl?`<img src="${foodPhotoUrl}" alt="Your selected meal photograph"/>`:'<span>Food photo preview (kept on this device only)</span>'}</div><div class="field"><label class="label" for="photo-food-search">Add items from the food catalogue</label><input class="input" type="search" id="photo-food-search" placeholder="Try dal, rice or sabji…" value="${escapeHtml(photoSearchQuery)}" autocomplete="off"/></div><div id="photo-food-results" class="photo-food-results">${matches.map(f=>`<button type="button" class="photo-food-match" data-action="photo-food-add" data-id="${escapeHtml(f.id)}">${svg('plus','tiny-icon')} ${escapeHtml(f.name)}</button>`).join('')}</div><form id="form-photo-meal"><div id="photo-meal-lines">${photoMealItems.map(item=>{const food=findFood(item.foodId);return food?`<div class="photo-meal-line"><span>${escapeHtml(food.name)}</span><input class="input" aria-label="Cooked weight for ${escapeHtml(food.name)}" type="number" name="grams-${escapeHtml(item.id)}" data-photo-line="${escapeHtml(item.id)}" value="${n(item.grams,food.defaultGrams)}" min="1" max="5000" step="1" inputmode="decimal" required/><span>g</span><button type="button" class="btn round" data-action="photo-food-remove" data-id="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(food.name)}">${svg('x','tiny-icon')}</button></div>`:'';}).join('')||'<p class="hint">Choose each item in the photograph above.</p>'}</div><div class="field"><label class="label">Meal</label><select name="meal" class="input">${MEALS.map(m=>`<option ${m===foodMeal?'selected':''}>${m}</option>`).join('')}</select></div><div class="field"><label class="label">Date</label><input name="date" class="input" type="date" value="${today()}" required/></div><div class="food-preview-macros" id="photo-total-preview">${foodNutritionPreview(totals)}</div><p class="hint">Home-recipe estimates, not measured values. Oil, ghee and cooking method may change the totals. No original image is saved.</p><button class="btn primary block" type="submit" ${photoMealItems.length?'':'disabled'}>Review and save ${photoMealItems.length} ${photoMealItems.length===1?'food':'foods'}</button></form>`);
}

const renderLater=()=>{render();};
const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
function themeChoice(){return ['light','dark'].includes(state?.preferences?.themeMode)?state.preferences.themeMode:'system';}
function effectiveTheme(){const selected=themeChoice();return selected==='system'?(window.matchMedia?.('(prefers-color-scheme: dark)')?.matches?'dark':'light'):selected;}
// The saved setting wins; the copy kept for the launch screen covers older backups without one.
function paletteChoice(){return normalisePalette(state?.preferences?.palette||storedPalette());}
function applyTheme(){const mode=effectiveTheme(),palette=paletteById(paletteChoice());document.documentElement.dataset.theme=mode;document.documentElement.dataset.palette=palette.id;document.documentElement.style.colorScheme=mode;rememberPalette(palette.id);for(const el of document.querySelectorAll('meta[name="theme-color"]')){if(el.media?.includes('dark')&&mode==='dark'||el.media?.includes('light')&&mode==='light'||!el.media){el.content=palette.chrome[mode];}}}

function haptic(kind='tap',force=false){
  // PWAs can only request vibration. Android, the browser and user settings decide whether it is felt.
  if(!force && state?.preferences?.haptics===false)return false;
  if(typeof navigator.vibrate!=='function')return false;
  const patterns={tap:22,check:34,success:[23,38,29],hold:40,warning:[42,55,42],test:[55,50,65]};
  try{return navigator.vibrate(patterns[kind]||patterns.tap)===true;}catch{return false;}
}
function motionChange(change,kind='tab',direction=1){
 const isMorph=kind==='expand'||kind==='minimize';
 const oldEl=isMorph?(kind==='expand'?document.querySelector('.floating-workout'):document.querySelector('.workout-focus-shell .top')):null;
 const oldRect=oldEl?.getBoundingClientRect();
 change();
 if(reducedMotion())return;
 const target=document.querySelector('.main');
 if(!target?.animate)return;
 for(const running of target.getAnimations())running.cancel();
 if(isMorph&&oldRect){
  const newEl=kind==='expand'?document.querySelector('.workout-focus-shell .top'):document.querySelector('.floating-workout');
  const dest=newEl?.getBoundingClientRect();
  if(dest?.width&&dest?.height){
   const ghost=document.createElement('div');ghost.className='workout-morph-ghost';
   ghost.style.cssText=`left:${oldRect.left}px;top:${oldRect.top}px;width:${oldRect.width}px;height:${oldRect.height}px`;
   document.body.appendChild(ghost);
   const dx=dest.left-oldRect.left,dy=dest.top-oldRect.top;
   const scaleX=Math.min(3,Math.max(.3,dest.width/oldRect.width));
   const scaleY=Math.min(3,Math.max(.3,dest.height/oldRect.height));
   const animation=ghost.animate([
    {transform:'translate3d(0,0,0) scale(1)',opacity:.84},
    {transform:`translate3d(${dx}px,${dy}px,0) scale(${scaleX},${scaleY})`,opacity:0}
   ],{duration:365,easing:'cubic-bezier(.22,1,.36,1)',fill:'forwards'});
   animation.finished.catch(()=>{}).finally(()=>ghost.remove());
  }
 }
 const isTab=kind==='tab',dx=isTab?0:0;
 if(isTab){target.classList.add('page-enter');clearTimeout(motionChange.t);motionChange.t=setTimeout(()=>document.querySelector('.main')?.classList.remove('page-enter'),1500);}
 target.animate([
  {transform:`translate3d(${dx}px,${isTab?0:9}px,0) scale(${isTab?1:.995})`,opacity:isTab?1:isMorph?.77:.94},
  {transform:'translate3d(0,0,0) scale(1)',opacity:1}
 ],{duration:isTab?190:300,easing:'cubic-bezier(.22,1,.36,1)',fill:'none'});
}

// v3.30: toasts sit just above the floating button and can offer Undo.
function notify(message,{undo=null,undoLabel='Undo'}={}){const el=$('#toast');if(!el)return;el.textContent='';const text=document.createElement('span');text.textContent=message;el.append(text);el.classList.toggle('has-undo',Boolean(undo));if(undo){const btn=document.createElement('button');btn.type='button';btn.className='toast-undo';btn.textContent=undoLabel;btn.addEventListener('click',async ev=>{ev.stopPropagation();el.classList.remove('show');clearTimeout(notify.timeout);try{await undo();}catch(err){console.warn(err);}},{once:true});el.append(btn);}el.classList.remove('show');void el.offsetWidth;el.classList.add('show');clearTimeout(notify.timeout);notify.timeout=setTimeout(()=>el.classList.remove('show'),undo?5500:3000);}
async function persist(){state.dirty=true;await put('state',state);}
function todaysTasks(){return [...state.tasks,...(state.dailyTasks||[]).filter(t=>t.date===today())];}
function allTasksComplete(){const list=todaysTasks();return list.length>0&&list.every(checkboxDone);}
function celebrateAllTasksIfNew(){
 const complete=allTasksComplete(),day=today();
 if(complete&&!wasAllTasksComplete&&state.taskCelebratedOn!==day){
  state.taskCelebratedOn=day;taskCelebration=day;
  haptic('success');playUiSound('celebrate');
  setTimeout(()=>{if(taskCelebration===day){taskCelebration=null;document.querySelector('.task-win-celebration')?.remove();}},5000);
 }
 wasAllTasksComplete=complete;
}
async function commit(){celebrateAllTasksIfNew();await persist();render();}
// First-use goal setup for guest access and successful account login.
// Existing saved fitness records never trigger this step retroactively.

function basicWorkoutTemplates(){return structuredClone(TEMPLATES);}
function ensureStarterWorkouts(){
 for(const starter of TEMPLATES)if(!state.templates.some(t=>t.id===starter.id))state.templates.push(structuredClone(starter));
}
async function setFitnessMode(mode,{firstChoice=false}={}){
 if(!FITNESS_MODES.includes(mode))throw Error('Choose Basic or Advanced.');
 if(state.session&&!state.session.minimized)throw Error('Minimise or complete the current workout before changing modes.');
 const previous={mode:state.fitnessMode,templates:state.templates,onboarded:state.dailyTargetsOnboarded,pending:state.basicOnboardingPending};
 state.fitnessMode=mode;
 if(mode==='basic'&&firstChoice)state.templates=basicWorkoutTemplates();
 else if(mode==='basic'&&!state.basicProfile)ensureStarterWorkouts();
 if(mode==='basic')state.basicOnboardingPending=!state.basicProfile;
 else state.basicOnboardingPending=false;
 if(firstChoice)state.dailyTargetsOnboarded=true;
 try{await persist();render();}
 catch(error){
  state.fitnessMode=previous.mode;state.templates=previous.templates;state.dailyTargetsOnboarded=previous.onboarded;state.basicOnboardingPending=previous.pending;
  throw error;
 }
 if(mode==='basic'&&state.basicOnboardingPending)setTimeout(()=>maybeShowBasicOnboarding(),0);
 if(mode==='advanced'&&!state.fitnessProfile){setTimeout(()=>launchPersonalJourney(),0);}
}
function maybeShowFitnessMode(){
 if(state?.fitnessMode||document.getElementById('recomp-first-run')||
    document.getElementById('recomp-mode-select')||modal)return;
 showFitnessModeSelection({onChoose:mode=>setFitnessMode(mode,{firstChoice:true})});
}
function maybeShowBasicOnboarding(force=false){
 if(state?.fitnessMode!=='basic'||(!force&&!state.basicOnboardingPending)||
    document.getElementById('recomp-first-run')||
    document.getElementById('recomp-mode-select')||
    document.getElementById('recomp-basic-onboarding')||modal)return false;
 return showBasicOnboarding({initial:state.basicProfile||{},onSave:async profile=>{
  if(state.session&&!state.session.minimized)throw Error('Finish or minimise your active workout first.');
  const programme=generateBasicProgramme(profile);
  const old={profile:state.basicProfile,programme:state.basicProgramme,pending:state.basicOnboardingPending,templates:state.templates,weights:state.weights};
  state.basicProfile=profile;state.basicProgramme=programme;state.basicOnboardingPending=false;
  // Retain all completed sessions, other templates and previously recorded body data.
  // Only previously generated Basic templates are replaced.
  state.templates=state.templates.filter(t=>!t.basicGenerated).concat(programme.workouts.map(t=>structuredClone(t)));
  if(!state.weights?.length)state.weights=[{id:uid(),date:today(),kg:profile.weightKg}];
  try{await persist();tab='workouts';lastMotionPage=null;render();notify('Your '+programme.days+'-day starter programme is ready.');setTimeout(()=>maybeShowReminderPrompt(),900);}
  catch(error){Object.assign(state,{basicProfile:old.profile,basicProgramme:old.programme,basicOnboardingPending:old.pending,templates:old.templates,weights:old.weights});throw error;}
 }});
}
// Launch the six-stage private journey, never a second scrolling form.
function launchPersonalJourney(){
 if(modal){modal=null;render();}
 return showPersonalJourney({
  profile:state.fitnessProfile,
  measurements:state.measurements?.at(-1)||null,
  onSave:async ({profile,measurements})=>{
   const clean=validateFitnessProfile(profile);
   const previousProfile=state.fitnessProfile,previousMeasurements=state.measurements;
   state.fitnessProfile=clean;
   if(Object.keys(measurements).length){
    const old=state.measurements?.at(-1)||{};
    state.measurements=[...state.measurements,{...old,...measurements,id:uid(),date:today()}];
   }
   try{await persist();}
   catch(err){state.fitnessProfile=previousProfile;state.measurements=previousMeasurements;throw err;}
   modal={type:'personal-prompt'};render();
   notify('Your personalised profile is saved. Review the prompt before sharing it with an AI.');
  }
 });
}
function personalPromptControls(){
 const profile=state.fitnessProfile;
 return `<div class="card stack gpt-routine-card"><div class="gpt-routine-head"><b>Personalised GPT routine</b><span class="pill">${profile?'Profile saved':'Profile not set'}</span></div>
 <p class="hint">Build a plan with your own GPT account. Recomp never sends anything for you, you copy the prompt yourself.</p>
 <div class="row wrap gpt-routine-actions"><button class="btn" data-action="fitness-profile">${profile?'Edit fitness profile':'Complete fitness profile'}</button>
 ${profile?'<button class="btn primary" data-action="copy-personal-prompt">Copy GPT planning prompt</button>':''}
 <button class="btn" data-action="personal-plan-upload">Import GPT JSON plan</button></div>
 ${Array.isArray(state.personalMeals)&&state.personalMeals.length?`<p class="hint">${state.personalMeals.length} meal suggestions saved from your imported plan (not added to diary).</p>`:''}
 </div>`;
}
function personalPlanPreviewHtml(plan){
 const info=previewPersonalPlan(plan);
 return `<div class="personal-plan-preview"><strong>${escapeHtml(info.title)}</strong>
 <p class="small muted">${info.workoutCount} workouts · ${info.exerciseCount} exercises · ${info.suggestedMeals} suggested meals</p>
 <p class="small muted">Daily energy: ${info.calories} kcal · Protein: ${info.protein} g (review estimates)</p>
 ${plan.workouts.map(w=>`<div><b>${escapeHtml(w.name)}</b><p class="small muted">${w.items.map(e=>escapeHtml(e[1])).join(' · ')}</p></div>`).join('')}
 </div>`;
}
function maybeShowInitialDailyTargets(){
 if(!state?.fitnessMode||document.getElementById('recomp-mode-select')||modal||!shouldShowDailyTargetsSetup({completed:state?.dailyTargetsOnboarded!==false,welcomeOpen:Boolean(document.getElementById('recomp-first-run'))})||document.getElementById('recomp-targets-setup'))return;
 showDailyTargetsSetup({goals:state.goals,onSave:async next=>{
  const previous=state.goals;
  state.goals={...state.goals,...next};state.dailyTargetsOnboarded=true;
  try{await persist();render();setTimeout(()=>maybeShowDailyTaskPrompt(),0);}catch(err){state.goals=previous;state.dailyTargetsOnboarded=false;throw err;}
 }});
}
// Once, at the end of first-time setup: offer reminders and ask Android (or the
// browser) for notification permission, so nobody has to dig through settings.
function maybeShowReminderPrompt(){
 if(!state?.fitnessMode||state.reminderPromptSeen===true||state.dailyTargetsOnboarded!==true||state.basicOnboardingPending||
  document.getElementById('recomp-first-run')||document.getElementById('recomp-mode-select')||
  document.getElementById('recomp-basic-onboarding')||document.getElementById('recomp-targets-setup')||
  document.getElementById('recomp-daily-tasks-prompt')||modal||confirmation||(state.session&&!state.session.minimized))return false;
 // v3.27: first, a short "here's how Recomp will help you" built from their answers.
 if(state.helpIntroSeen!==true){modal={type:'help-intro'};render();return true;}
 state.reminderPromptSeen=true;put('state',state).catch(console.error);
 modal={type:'reminder-prompt'};render();
 return true;
}
function trainingDaysForReminders(){
 const map={monday:'Mon',tuesday:'Tue',wednesday:'Wed',thursday:'Thu',friday:'Fri',saturday:'Sat',sunday:'Sun'};
 const days=(state.basicProgramme?.daysOfWeek||[]).map(d=>map[String(d).toLowerCase()]).filter(Boolean);
 return days.length?days:['Mon','Wed','Fri'];
}
function reminderPromptView(){
 const days=trainingDaysForReminders();
 return modalShell('Get reminders?',`<form id="form-reminder-prompt"><p class="reminder-prompt-intro">Recomp can nudge you to drink water, log meals and train. Change them any time in Settings › Reminders.</p>
 <div class="reminder-prompt-list">
  <label class="reminder-pick"><input type="checkbox" name="water" checked/><span><b>Drink water</b><small>Every 2 hours, 9 am to 9 pm</small></span></label>
  <label class="reminder-pick"><input type="checkbox" name="meals" checked/><span><b>Log my meals</b><small>Breakfast, lunch and dinner</small></span></label>
  <label class="reminder-pick"><input type="checkbox" name="workout" checked/><span><b>Workout alarm</b><small>6 pm on ${escapeHtml(days.join(', '))}</small></span></label>
 </div>
 <p class="hint">${nativeRemindersAvailable()?'Android will ask you to allow notifications next.':'On the website, reminders show while Recomp is open.'}</p>
 <div class="reminder-prompt-actions"><button type="submit" class="btn primary block">Turn on reminders</button><button type="button" class="btn ghost block" data-action="reminder-prompt-skip">Not now</button></div></form>`);
}
// First app open per calendar day. A snoozed planner can reappear after one hour
// when the user returns, or immediately via Plan today on the Home screen.
function maybeShowDailyTaskPrompt(force=false){
 const date=today();
 if(state?.dailyTargetsOnboarded!==true||!state.fitnessMode||document.hidden||
  document.getElementById('recomp-first-run')||
  document.getElementById('recomp-targets-setup')||
  document.getElementById('recomp-basic-onboarding')||
  document.getElementById('recomp-daily-tasks-prompt')||document.querySelector('.perm-overlay')||
  modal||confirmation||restSheet||(state.session&&!state.session.minimized&&tab==='workouts'))return false;
 if(!force&&maybeShowReminderPrompt())return false;
 if(!force&&!shouldAskForDailyTasks(state.dailyTaskPlanning,date,Date.now()))return false;
 return showDailyTaskPrompt({date,
  onSave:async labels=>{
   const added=makeTodaysTasks(labels,date,uid);
   const previous=state.dailyTaskPlanning;
   state.dailyTasks??=[];state.dailyTasks.push(...added);
   state.dailyTaskPlanning=dailyTaskRecord(date,'planned');
   try{await persist();render();}catch(err){state.dailyTasks.splice(-added.length,added.length);state.dailyTaskPlanning=previous;throw err;}
   notify(added.length+' task'+(added.length===1?'':'s')+' added for today.');
  },
  onSnooze:async()=>{
   const previous=state.dailyTaskPlanning;
   state.dailyTaskPlanning=dailyTaskRecord(date,'snoozed');
   try{await persist();render();}catch(err){state.dailyTaskPlanning=previous;throw err;}
   notify('Snoozed for 1 hour. Use Plan today to add tasks sooner.');
  },
  onSkip:async()=>{
   const previous=state.dailyTaskPlanning;
   state.dailyTaskPlanning=dailyTaskRecord(date,'skipped');
   try{await persist();render();}catch(err){state.dailyTaskPlanning=previous;throw err;}
   notify('No extra tasks today. Your routine stays ready.');
  }
 });
}
async function addQuickWater(ml){ml=Math.round(ml);if(ml<1)return;playWaterSound();const entry={id:uid(),date:today(),ml};state.water.push(entry);waterCelebration={id:entry.id,ml};haptic('success');await commit();const id=entry.id;setTimeout(()=>{if(waterCelebration?.id===id){waterCelebration=null;if(tab==='home'&&!modal)render();}},5200);}
async function undoCelebrationWater(){if(!waterCelebration)return;const {id}=waterCelebration;state.water=state.water.filter(x=>x.id!==id);waterCelebration=null;await commit();notify('Sip un-sipped.');}
async function removeRecentWater(){let left=n(state.waterDefault,250)||250,removed=0;for(let i=state.water.length-1;i>=0&&left>0;i--){const entry=state.water[i];if(entry.date!==today())continue;const deduction=Math.min(left,n(entry.ml));entry.ml-=deduction;removed+=deduction;left-=deduction;if(waterCelebration?.id===entry.id)waterCelebration=null;if(entry.ml<=0)state.water.splice(i,1);}if(!removed){notify('No water logged today to subtract.');return;}await commit();notify(`−${num(removed)} ml. Adjusted your water total.`);}

function daily(list,day=today()){return list.filter(x=>x.date===day);}
function nutritionTotals(day=today()){return daily(state.food,day).reduce((a,x)=>{for(const k of ['calories','protein','carbs','fat','fibre'])a[k]+=n(x[k]);return a;},{calories:0,protein:0,carbs:0,fat:0,fibre:0});}
function waterSum(day=today()){return daily(state.water,day).reduce((s,x)=>s+n(x.ml),0);}
function activityToday(day=today()){return state.activity.find(x=>x.date===day)||{steps:0,activeCalories:0};}
// v3.30: weigh-ins, heart rate and other apps' workouts, when allowed.
async function syncHealthExtras(){
 const x=await readHealthExtras(14);if(!x)return '';
 const notes=[];
 if(x.weights.length){const r=mergeHealthWeights(state.weights,x.weights);state.weights=r.weights;if(r.added)notes.push(`${r.added} weigh-in${r.added===1?'':'s'} added`);}
 if(x.heartRate){const day=today(),i=state.activity.findIndex(a=>a.date===day);if(i>=0)state.activity[i]={...state.activity[i],heartRate:x.heartRate};}
 if(x.workouts.length){const old=new Set((state.externalWorkouts||[]).map(w=>w.id));state.externalWorkouts=[...(state.externalWorkouts||[]).filter(w=>Date.now()-w.start<60*864e5&&!x.workouts.some(n=>n.id===w.id)),...x.workouts].sort((a,b)=>b.start-a.start).slice(0,120);const fresh=x.workouts.filter(w=>!old.has(w.id)).length;if(fresh)notes.push(`${fresh} workout${fresh===1?'':'s'} from other apps`);}
 if(x.sleep.length){const before=(state.sleep||[]).length;state.sleep=mergeSleepNights(state.sleep,x.sleep);const added=state.sleep.length-before;if(added>0)notes.push(`${added} night${added===1?'':'s'} of sleep`);}
 return notes.length?' '+notes.join(', ')+'.':'';
}
// v3.31.1: a quiet Health Connect sync when the app opens or comes back to the
// front, at most every 15 minutes. No pop-ups, and typed-in steps are kept.
let lastQuietHealthSync=0;
async function quietHealthSync(){
 if(!nativeHealthAvailable()||stepRefresh||Date.now()-lastQuietHealthSync<15*60e3)return;
 lastQuietHealthSync=Date.now();
 try{
  const date=today(),previous=state.activity.find(x=>x.date===date);
  const next=await readHealthConnectDay(date);
  const typed=previous&&previous.source!=='Health Connect'&&(Number(previous.steps)>0||Number(previous.activeCalories)>0);
  const empty=next.steps===0&&next.activeCalories===0;
  if(!typed&&!empty)state.activity=mergeDailyActivity(state.activity,next);
  await syncHealthExtras().catch(err=>console.warn('Health extras',err));
  await persist();
  const typing=document.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]');
  if(!modal&&!typing&&!state.session)render();
 }catch(err){console.info('Quiet Health Connect sync skipped:',err?.message||err);}
}
async function syncNativeActivity(){
 if(!nativeHealthAvailable())throw new Error('Health Connect requires the Recomp Android wrapper. A PWA cannot read it directly.');
 const date=today(),previous=state.activity.find(x=>x.date===date);
 const next=await readHealthConnectDay(date);
 if(previous&&previous.source!=='Health Connect'&&(Number(previous.steps)>0||Number(previous.activeCalories)>0)){
  if(!await confirmInApp("Replace today's manually entered steps and active calories with Health Connect totals? Older dates remain unchanged."))return;
 }
 if(next.steps===0&&next.activeCalories===0&&previous&&(previous.steps||previous.activeCalories)){
  notify('No activity returned from Health Connect; existing manual values were kept.');return;
 }
 state.activity=mergeDailyActivity(state.activity,next);
 const extra=await syncHealthExtras().catch(err=>{console.warn('Health extras',err);return '';});
 await commit();
 notify('Health Connect: '+num(next.steps)+' steps · '+num(next.activeCalories)+' active kcal.'+extra+describeHealthSources(next));
}
function checkboxDone(task){let d=today();if(Object.prototype.hasOwnProperty.call(state.taskChecks?.[d]||{},task.id))return Boolean(state.taskChecks[d][task.id]);if(task.auto==='protein')return nutritionTotals(d).protein >= state.goals.protein;if(task.auto==='steps')return activityToday(d).steps >= state.goals.steps;if(task.auto==='water')return waterSum(d)>=state.goals.water;if(task.auto==='workout')return state.workoutHistory.some(w=>w.date===d);return Boolean(state.taskChecks[d]?.[task.id]);}
function progress(value,max){return `<div class="progress"><div style="width:${Math.min(100,Math.max(0,max?n(value)/n(max)*100:0))}%"></div></div>`;}
function iconButton(icon,action,extra='',title=''){return `<button class="btn ${extra}" data-action="${action}" ${title?`aria-label="${escapeHtml(title)}"`:''}>${svg(icon)}</button>`;}
// ---- Premium UI helpers (v2.2): greetings, rings, witty status lines, charts -------------
const EYEBROWS={home:'Today',workouts:'Train',nutrition:'Fuel',body:'Progress',you:'You',settings:'Settings'};
const METRIC_COLOURS={protein:'var(--c-protein)',walk:'var(--c-steps)',flame:'var(--c-burn)',water:'var(--c-water)',chart:'var(--accent)'};
function greeting(hour=new Date().getHours(),name=''){
 const who=name?escapeHtml(String(name).trim().slice(0,40)):'';
 if(hour<5)return who?'Still up, '+who+'?':'Night owl.';
 if(hour<12)return who?'Morning, '+who+'.':'Morning, champ.';
 if(hour<17)return who?'Afternoon, '+who+'.':'Afternoon push.';
 if(hour<22)return who?'Evening, '+who+'.':'Evening, closer.';
 return who?'Good night, '+who+'.':'Last call.';
}
function ringSvg(rings){ // rings: [{pct,cls,r}] drawn from the outside in
 const SIZE=200,C=SIZE/2;
 return `<svg class="rings" viewBox="0 0 ${SIZE} ${SIZE}" aria-hidden="true">${rings.map(({pct,cls,r})=>{const circ=2*Math.PI*r,off=circ*(1-Math.min(1,Math.max(0,pct)));return `<circle class="ring-track" cx="${C}" cy="${C}" r="${r}"/><circle class="ring-bar ${cls}" cx="${C}" cy="${C}" r="${r}" style="--c:${circ.toFixed(1)}" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>`;}).join('')}</svg>`;
}
function dayQuip({nutr,w,act,checked,totalTasks}){
 const g=state.goals,pCal=n(nutr.calories)/n(g.calories,1),pPro=n(nutr.protein)/n(g.protein,1),pWat=w/n(g.water,1),pSteps=n(act.steps)/n(g.steps,1);
 const hour=new Date().getHours();
 if(totalTasks&&checked===totalTasks)return 'Every box ticked. Frankly, show-off behaviour.';
 if(pCal>1.1)return 'Over target. One good meal does not undo a good week.';
 if(pPro>=1&&pWat>=1)return 'Protein and water both done. The gains department salutes you.';
 if(pPro>=1)return 'Protein target smashed. Your muscles are writing you a thank-you note.';
 if(pWat>=1)return 'Hydration complete. You are basically a houseplant now.';
 if(pSteps>=1)return 'Step goal done. Your watch is thrilled.';
 if(!state.food.some(f=>f.date===today())&&hour<11)return 'Blank slate. Log breakfast and make it interesting.';
 if(!state.food.some(f=>f.date===today())&&hour>=15)return 'Nothing logged yet. Your future self would like receipts.';
 if(pCal>0.6)return 'Past halfway on fuel. Steady, not stressed.';
 return 'Small wins stack. Pick one and go get it.';
}
function weightDeltaQuip(list){const sorted=[...list].sort((a,b)=>a.date.localeCompare(b.date));if(sorted.length<2)return sorted.length?'Baseline set':'Step on the scale';const d=Math.round((sorted.at(-1).kg-sorted.at(-2).kg)*10)/10;return d===0?'Steady as a rock':`${d>0?'+':'−'}${Math.abs(d)} kg since last`;}
function weightChart(points){
 if(points.length<2)return points.length?`<p class="hint" style="margin:14px 0 4px">One weigh-in logged. Add another next week and the line shows up.</p>`:'';
 const W=320,H=130,padX=12,padTop=16,padBot=22;
 const vals=points.map(p=>p.kg),lo=Math.min(...vals),hi=Math.max(...vals),span=Math.max(0.6,hi-lo);
 const min=lo-span*0.25,max=hi+span*0.25;
 const x=i=>padX+(W-padX*2)*(i/(points.length-1));
 const y=v=>padTop+(H-padTop-padBot)*(1-(v-min)/(max-min));
 const pts=points.map((p,i)=>[x(i),y(p.kg)]);
 // smooth (Catmull-Rom → cubic Bézier) line
 let d=`M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
 for(let i=0;i<pts.length-1;i++){const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
  d+=` C${(p1[0]+(p2[0]-p0[0])/6).toFixed(1)},${(p1[1]+(p2[1]-p0[1])/6).toFixed(1)} ${(p2[0]-(p3[0]-p1[0])/6).toFixed(1)},${(p2[1]-(p3[1]-p1[1])/6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;}
 const area=`${d} L${pts.at(-1)[0].toFixed(1)},${H-padBot} L${pts[0][0].toFixed(1)},${H-padBot} Z`;
 const last=pts.at(-1);
 return `<div class="weight-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight trend from ${lo} to ${hi} kilograms"><defs><linearGradient id="wcFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".32"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
  ${[0,1,2].map(i=>`<line class="wc-grid" x1="${padX}" x2="${W-padX}" y1="${(padTop+(H-padTop-padBot)*i/2).toFixed(1)}" y2="${(padTop+(H-padTop-padBot)*i/2).toFixed(1)}"/>`).join('')}
  <path d="${area}" fill="url(#wcFill)"/><path class="wc-line" d="${d}"/>
  ${pts.slice(0,-1).map(p=>`<circle class="wc-dot" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="3.2"/>`).join('')}
  <circle class="wc-pulse" cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="6"/><circle class="wc-dot last" cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="5"/>
  <text class="wc-label" x="${padX}" y="${H-5}">${escapeHtml(dateDisplay(points[0].date).replace(/ \d{4}$/,''))}</text>
  <text class="wc-label" x="${W-padX}" y="${H-5}" text-anchor="end">${escapeHtml(dateDisplay(points.at(-1).date).replace(/ \d{4}$/,''))}</text></svg></div>`;
}
function historyHeaderButton(kind){const food=kind==='food';return `<button type="button" class="btn round history-trigger" title="${food?'Food history':'Workout history'}" aria-label="${food?'View food history':'View workout history'}" data-action="toggle-history">${svg('history')}</button>`;}
// Saved subtitles may end with an exercise count that goes stale after edits; the card shows the live count instead.
function planSubtitle(text=''){return String(text||'').replace(/\s*·\s*\d+\s+exercises?\s*$/i,'').replace(/\s*·\s*$/,'').trim();}
function heading(title,desc='',action=''){const isDark=effectiveTheme()==='dark';return `<header class="top"><div>${tab==='settings'?'':`<div class="eyebrow">${EYEBROWS[tab]||'Recomp'}</div>`}<h1 class="page-title">${title}</h1>${desc?`<div class="subhead">${desc}</div>`:''}</div><div class="right-actions">${action}<button type="button" class="btn round theme-trigger" title="Switch to ${isDark?'day':'night'} mode" aria-label="Switch to ${isDark?'light':'dark'} mode" data-action="toggle-theme">${svg(isDark?'sun':'moon')}</button>${tab==='settings'?'':`<button class="btn round settings-trigger" title="Open settings" aria-label="Open settings" data-action="settings">${svg('settings')}</button>`}</div></header>`;}
function metric(title,value,goal,unit,iconName,action='',quip=''){
 const logged=value!==null&&value!==undefined&&value!=='';
 const tag=action?'button':'div';
 return `<${tag} class="card metric ${action?'metric-interactive':''} ${iconName==='flame'?'energy-out':''}" style="--mc:${METRIC_COLOURS[iconName]||'var(--accent)'}" ${action?`type="button" data-action="${action}" aria-label="${escapeHtml(title)}: ${logged?num(value):'not recorded'} ${unit}. Tap to ${action==='metric-water'?'log water':action==='refresh-steps'?'refresh steps':'update activity'}."`:''}><div class="metric-top"><span class="muted strong small">${title}</span><span class="metric-icon">${svg(iconName,'sm-icon')}</span></div><div class="big">${logged?num(value):'—'} <span class="small muted">${logged?unit:''}</span></div>${goal?progress(value,goal):'<div></div>'}<div class="metric-foot"><span>${quip|| (!logged?'Not recorded yet':goal===null?'Manually tracked':`Goal: ${num(goal)} ${unit}`)}</span><span>${goal?Math.round(value/goal*100)+'%':''}</span></div></${tag}>`;
}
function taskList(){
 const tasks=todaysTasks();
 if(!tasks.length)return `<div class="empty-tasks">A fresh start. Add a daily task to build your routine.</div>`;
 return tasks.map(t=>{
   const done=checkboxDone(t);
   const id=escapeHtml(t.id),name=escapeHtml(t.label);
   const managing=taskActionsId===t.id;
   return `<div class="check-task ${done?'is-done':''} ${managing?'task-management-open':''}" data-task-row="${id}" tabindex="0" role="group" aria-label="${name}. Tap the checkbox to complete; press and hold to edit or delete.">
    <label class="task-check-label"><input class="checkbox" type="checkbox" data-task-id="${id}" ${done?'checked':''} aria-label="Mark ${name} as ${done?'not done':'done'}"/><span class="task-text">${name}</span>${t.date?'<span class="daily-task-once">Today only</span>':''}</label>
    ${managing?`<div class="task-row-actions" aria-label="Actions for ${name}"><button type="button" class="task-icon-btn" data-action="edit-task" data-id="${id}" aria-label="Edit ${name}" title="Edit task">${svg('edit','tiny-icon')}</button><button type="button" class="task-icon-btn delete-task" data-action="delete-task" data-id="${id}" data-hold="1200" aria-label="Hold to delete ${name}" title="Hold to delete">${svg('trash','tiny-icon')}</button></div>`:''}
   </div>`;
 }).join('');
}
function taskWinView(){
 const bits=Array.from({length:32},(_,i)=>{
  const angle=i*2*Math.PI/32,dist=125+(i%5)*25;
  return `<i style="--tx:${Math.round(Math.cos(angle)*dist)}px;--ty:${Math.round(Math.sin(angle)*dist)}px;--delay:${i%5*28}ms;--hue:${i%3===0?'156':i%3===1?'48':'192'}"></i>`;
 }).join('');
 return `<div class="task-win-celebration" role="status" aria-live="polite">
  <div class="task-win-burst" aria-hidden="true">${bits}</div>
  <div class="task-win-message"><span class="task-win-star" aria-hidden="true">✦</span><strong>Every task, done!</strong><span>You've crushed today's list. Keep that momentum.</span></div>
 </div>`;
}
function homeTasksSection(checked){return `<section class="dashboard-tasks" aria-label="Daily tasks">
  <div class="section-head"><div><h2 class="section-title">Daily tasks</h2><div class="muted small">Tap to tick · hold to edit.</div></div><div class="row daily-task-header-actions"><span class="pill">${checked}/${todaysTasks().length} done</span><button type="button" class="btn daily-plan-reopen" data-action="plan-today">${svg('calendar','tiny-icon')} Plan today</button><button type="button" class="btn task-add-btn" data-action="add-task">${svg('plus','tiny-icon')} Add</button></div></div>
  <div class="card daily-tasks">${taskList()}</div>
 </section>`;}
function homeView(){const nutr=nutritionTotals(),act=activityToday(),w=waterSum(),checked=todaysTasks().filter(checkboxDone).length;const waterAmount=n(state.waterDefault,250)||250;const account=getClerkAccount(),viewerName=account?.firstName||account?.name?.split(/\s+/)[0]||'';const blocks={
 checkin:`${homeCheckinHtml()}`,
 rings:`<section class="summary-hero hero-rings foil-tint" aria-label="Today's rings"><div class="rings-wrap">${ringSvg([{pct:n(nutr.calories)/n(state.goals.calories,1),cls:'fuel',r:90},{pct:n(nutr.protein)/n(state.goals.protein,1),cls:'protein',r:75},{pct:w/n(state.goals.water,1),cls:'water',r:60}])}<div class="rings-center"><span class="rings-num">${num(Math.max(0,state.goals.calories-nutr.calories))}</span><span class="rings-label">kcal left</span></div></div><div class="rings-legend"><div class="legend-row" style="--c:var(--c-fuel)"><i></i><span>Fuel</span><b>${num(nutr.calories)}<small>/ ${num(state.goals.calories)}</small></b></div><div class="legend-row" style="--c:var(--c-protein)"><i></i><span>Protein</span><b>${num(nutr.protein)}<small>/ ${num(state.goals.protein)} g</small></b></div><div class="legend-row" style="--c:var(--c-water)"><i></i><span>Water</span><b>${num(w)}<small>/ ${num(state.goals.water)} ml</small></b></div></div></section>`,
 protein:`${metric('Protein',nutr.protein,state.goals.protein,'g','protein','',nutr.protein>=state.goals.protein?'Gains secured':'Feed the gains')}`,
 steps:`${metric('Steps',act.steps,state.goals.steps,'','walk','open-steps','Tap for your week')}`,
 burnt:`${metric('Calories burnt',act.activeCalories,null,'kcal','flame','metric-active',act.activeCalories?'Tap to update':'Go on, break a sweat ↗')}`,
 water:`${metric('Water',w,state.goals.water,'ml','water','metric-water',`Tap for +${num(waterAmount)} ml`)}`,
 heart:`${heartRateLine(act.heartRate)}`,
 tasks:`${homeTasksSection(checked)}`,
 hydration:waterBottleHtml(w,waterAmount)
 };
 return `
${heading(greeting(new Date().getHours(),viewerName),new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}))}
<div class="dashboard-intro" role="text" aria-label="${escapeHtml(dayQuip({nutr,w,act,checked,totalTasks:todaysTasks().length}))}"><span class="orbit-dot" aria-hidden="true"></span><span data-motion-motivation aria-hidden="true">${escapeHtml(dayQuip({nutr,w,act,checked,totalTasks:todaysTasks().length}))}</span></div>
${webBackupDue()?`<div class="card row space backup-nudge"><div><b>Time for your ${autoBackupSettings(state.autoBackup).frequency==='daily'?'daily':'weekly'} backup</b><div class="small muted">${escapeHtml(backupAge(state.lastExportAt).text)}. Your records only live in this browser.</div></div><div class="row gap-4"><button class="btn ghost" data-action="backup-nudge-dismiss" aria-label="Remind me tomorrow">Later</button><button class="btn primary" data-action="export-backup">Back up</button></div></div>`:''}
${stepRefreshInfo?`<div class="connection-note">${svg('info','tiny-icon')} <span><b>Health Connect is not available in this browser.</b> You can still enter steps and calories manually.</span><button class="btn ghost" data-action="activity">Edit</button></div>`:''}
${homeEditing?homeLayoutEditor(state.preferences?.homeLayout):''}
${state.session?`<div class="section-head"><h2 class="section-title">Unfinished business</h2></div><div class="card row space"><div><b>${escapeHtml(state.session.name)}</b><div class="small muted">Your session is saved and the bar is still warm.</div></div><button class="btn primary" data-action="resume-workout">Resume</button></div>`:''}
${renderHomeBlocks(blocks,state.preferences?.homeLayout)}
<div class="home-customise-bar"><button type="button" class="btn ghost" data-action="home-customise" aria-expanded="${homeEditing?'true':'false'}">${svg('settings','tiny-icon')} ${homeEditing?'Done':'Customise Home'}</button></div>`;}
function mealGuideView(){
 const items=mealGuideItems();
 const renderGroup=(group)=>{
  const list=items.filter(item=>item.group===group);
  return list.map(item=>{
   const open=mealGuideActionsId===item.id;
   // Presentation labels are short, but saved guide entries are never rewritten.
   const visibleLabel=item.id==='guide-breakfast'&&['Eggs & toast','Breakfast'].includes(item.label)?'Breakfast':
       item.id==='guide-protein'&&item.label==='Protein foods'?'Protein':
       item.id==='guide-veg'&&item.label==='Vegetables'?'Fibre':item.label;
   return `<div class="meal-guide-entry meal-guide-option ${open?'meal-guide-edit-open':''}" data-guide-item="${escapeHtml(item.id)}" tabindex="0" role="group" aria-label="${escapeHtml(visibleLabel)}. Press and hold to edit or delete.">
     <div class="meal-guide-entry-copy"><span class="meal-guide-type">${escapeHtml(visibleLabel)}</span><p>${escapeHtml(item.description)}</p></div>
     ${open?`<div class="meal-guide-entry-actions"><button type="button" class="btn guide-item-button" data-action="edit-guide-item" data-id="${escapeHtml(item.id)}" aria-label="Edit ${escapeHtml(visibleLabel)}">${svg('edit','tiny-icon')} Edit</button><button type="button" class="btn danger guide-item-button" data-action="delete-guide-item" data-id="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(visibleLabel)}">${svg('trash','tiny-icon')} Delete</button></div>`:''}
    </div>`;
  }).join('') || `<p class="meal-guide-no-items">No entries in this section.</p>`;
 };
 return `<section class="meal-guide meal-guide-compact" aria-label="Your Everyday Plate">
  <div class="meal-guide-heading"><h3>Your Everyday Plate</h3></div>
  <div class="meal-guide-compact-list" aria-label="Breakfast options">${renderGroup('Breakfast')}</div>
  <div class="meal-guide-compact-subhead">Lunch / Dinner</div>
  <div class="meal-guide-compact-list" aria-label="Lunch and dinner options">${renderGroup('Lunch & Dinner')}</div>
  <p class="meal-guide-compact-note">Portion guide · Hold an entry to edit</p>
 </section>`;
}
function personalMealSuggestionsView(){
 if(state.fitnessMode!=='advanced'||!Array.isArray(state.personalMeals)||!state.personalMeals.length)return '';
 return `<details class="card personalised-diet-suggestions">
  <summary>My personalised meal suggestions · ${state.personalMeals.length}</summary>
  <p class="hint">These are GPT-generated estimates, not verified dietary prescriptions. They are suggestions only and won't count towards today's intake until you choose to log one.</p>
  ${state.personalMeals.map((m,i)=>`<div class="list-entry"><div style="flex:1"><b>${escapeHtml(m.name)}</b><p class="small muted">${escapeHtml(m.meal)} · ${Math.round(m.grams)} g · ${Math.round(m.calories)} kcal · ${Math.round(m.protein)} g protein</p>${m.notes?`<p class="hint">${escapeHtml(m.notes)}</p>`:''}</div>
  <button class="btn" data-action="log-personal-meal" data-index="${i}">Log meal</button></div>`).join('')}
 </details>`;
}
function nutritionView(){if(historyPanel==='food')return foodHistoryHtml(state.food);
 const t=nutritionTotals(),entries=daily(state.food);const MACRO_COLOUR={protein:'var(--c-protein)',carbs:'var(--c-carb)',fat:'var(--c-fat)',fibre:'var(--c-fibre)'};let bar= ['protein','carbs','fat','fibre'].map(k=>`<div class="macro-row" style="--mc:${MACRO_COLOUR[k]}"><div class="row space small"><span class="strong"><i class="macro-dot"></i>${k[0].toUpperCase()+k.slice(1)}</span><span><strong>${Math.round(t[k])}</strong> / ${state.goals[k]} g</span></div>${progress(t[k],state.goals[k])}</div>`).join('');return `${heading('Fuel up.','Logging beats guessing. Every single time.',historyHeaderButton('food'))}<div class="summary-hero nutrition-intake-card"><div class="eyebrow">Today's intake</div><div class="hero-number" style="margin-top:12px">${num(t.calories)} <span class="muted small">/ ${num(state.goals.calories)} kcal</span></div><div style="margin:16px 0 20px;--mc:var(--c-fuel)">${progress(t.calories,state.goals.calories)}</div><div style="margin-top:4px">${bar}</div><button type="button" class="btn block plate-guide-button" data-action="open-meal-guide">${svg('food','tiny-icon')} Plate guide · what a balanced meal looks like</button></div><div class="mp-launch card"><div><b>Recipes & weekly plan</b><p class="hint">Save recipes, plan dinner and next-day lunch, and build your grocery list.</p></div><button type="button" class="btn primary" data-action="open-meal-planner">Open planner</button></div>${personalMealSuggestionsView()}<div class="tab-row"><button class="tab ${nutritionPanel==='diary'?'active':''}" data-action="nutrition-panel" data-panel="diary">Food diary</button><button class="tab ${nutritionPanel==='favourites'?'active':''}" data-action="nutrition-panel" data-panel="favourites">Quick add</button></div>${nutritionPanel==='diary'?['Breakfast','Lunch','Dinner','Snack'].map(meal=>{let foods=entries.filter(x=>x.meal===meal);return `<div class="card" style="margin-bottom:12px"><div class="row space"><h3 class="section-title">${meal}</h3><div class="row gap-4 diary-meal-actions">${foods.length?`<button class="btn ghost" data-action="food-save-meal" data-meal="${meal}" title="Save these foods as a meal you can log in one tap">${svg('plus','tiny-icon')} Save meal</button>`:sameAsYesterday(state.food,meal,today()).length?`<button class="btn ghost" data-action="food-same-yesterday" data-meal="${meal}">↻ Same as yesterday</button>`:''}<button class="btn ghost" data-action="add-food" data-meal="${meal}">${svg('plus','tiny-icon')} Add</button></div></div>${foods.length?foods.map(f=>`<div class="swipe-row" data-swipe-id="${f.id}"><button type="button" class="swipe-delete" data-action="swipe-delete-food" data-id="${f.id}" tabindex="-1" aria-hidden="true">${svg('trash','tiny-icon')} Delete</button><div class="list-entry swipe-front"><div class="list-icon">${svg('food')}</div><div style="flex:1"><div class="strong">${escapeHtml(f.name)}</div><div class="small muted">${foodAmountLabel(f)}${num(f.protein)} g protein · ${num(f.carbs)} g carbs${f.aiEstimate?' · photo estimate':''}</div></div><div style="text-align:right"><div class="log-amount">${num(f.calories)} kcal</div><button class="food-row-more" data-action="delete-food" data-id="${f.id}" data-hold="1200" title="Hold to delete, or swipe left" aria-label="Hold to delete ${escapeHtml(f.name)}">${svg('trash','tiny-icon')}</button></div></div></div>`).join(''):`<div class="hint" style="padding:16px 0">Empty plate, clean slate. Tap Add to fix that.</div>`}</div>`}).join(''):`${(state.savedMeals||[]).length?`<div class="card saved-meals-card" style="margin-bottom:12px"><h3 style="margin-top:0">Your meals</h3>${state.savedMeals.map(m=>{const t=savedMealTotals(m);return `<div class="list-entry"><div style="flex:1"><b>${escapeHtml(m.name)}</b><div class="hint">${m.items.length} ${m.items.length===1?'food':'foods'} · ${t.calories} kcal · ${t.protein} g protein</div></div><button class="btn ghost" data-action="delete-saved-meal" data-id="${m.id}" data-hold="1200" title="Hold to delete" aria-label="Hold to delete ${escapeHtml(m.name)}">${svg('trash','tiny-icon')}</button><button class="btn" data-action="log-saved-meal" data-id="${m.id}">Log</button></div>`;}).join('')}</div>`:''}<div class="card"><h3 style="margin-top:0">Recent foods</h3>${[...state.food].reverse().filter((f,i,arr)=>arr.findIndex(x=>x.name===f.name)===i).slice(0,15).map(f=>`<div class="list-entry"><div style="flex:1"><b>${escapeHtml(f.name)}</b><div class="hint">${f.calories} kcal · ${f.protein} g protein</div></div><button class="btn" data-action="repeat-food" data-id="${f.id}">Add today</button></div>`).join('')||'<p class="muted small">Log a few meals and your regulars will queue up here for one-tap repeats.</p>'}</div>`}${state.food.length?'':`<div class="outline-banner" style="margin-top:15px">${svg('info','sm-icon')} <b>Tip:</b> Search ${FOOD_COUNT.toLocaleString('en-GB')} foods offline, from everyday basics like eggs, avocado and peanut butter toast to Indian home cooking. Packaged-food barcode lookup is available. Photo recognition is optional; confirm foods and weights. Review cooking oil and ingredients before logging.</div>`}`;}
const PHOTO_VIEWS=['Front','Left side','Right side','Back'];
function photoThumb(p){
 const url=photoUrls.get(p.id),alt=escapeHtml(p.view+' progress photograph from '+dateDisplay(p.date));
 return `<div class="album-photo"><div class="album-frame">${url?`<img loading="lazy" src="${url}" alt="${alt}"/>`:`<div class="photo-empty">${svg('camera')}</div>`}</div><div class="album-caption"><span>${escapeHtml(p.view)}</span><button class="album-delete" data-action="delete-photo" data-id="${p.id}" data-hold="1200" aria-label="Hold to delete ${alt}" title="Hold to delete">${svg('trash','tiny-icon')}</button></div></div>`;
}
function photosView(){
 const groups=new Map();
 for(const p of [...state.photos].sort((a,b)=>b.date.localeCompare(a.date))){if(!groups.has(p.date))groups.set(p.date,[]);groups.get(p.date).push(p);}
 const pairs=state.photos.filter(p=>p.view===compareView).sort((a,b)=>a.date.localeCompare(b.date));
 const choices=pairs.map(p=>`<option value="${p.id}">${dateDisplay(p.date)}</option>`).join('');
 return `<section class="photos-page">
 <div class="photo-toolbar"><div><h2 class="section-title">Your photo timeline</h2><p class="hint">A consistent pose tells a clearer story.</p></div><button class="btn primary" data-action="open-photo-guide">${svg('camera','tiny-icon')} Guided camera</button></div>
 <div class="photo-toolbar secondary"><span class="muted small">Every two weeks · Front, sides, back</span><button class="btn" data-action="add-photo">${svg('plus','tiny-icon')} Upload photos</button></div>
 <p class="hint">Photos stay on your device unless you deliberately use your private cloud backup. The guide overlays your earlier image, not an AI-altered body.</p>
 ${groups.size?[...groups].map(([date,photos])=>`<article class="photo-album card"><div class="photo-album-head"><div class="eyebrow">PROGRESS LOG</div><div class="album-date">${dateDisplay(date)}</div><span class="muted micro">${photos.length} view${photos.length>1?'s':''}</span></div><div class="album-grid">${photos.map(photoThumb).join('')}</div></article>`).join(''):'<div class="photo-empty-state"><span class="camera-emoji">◌</span><strong>The first frame is yours.</strong><p class="muted small">Start with front, side and back. Return in two weeks for a fair comparison.</p></div>'}
 <section class="photo-compare-card card"><div class="row space"><div><h2 class="section-title">Compare the changes</h2><p class="hint">Same angle, same framing, different date.</p></div></div>
 <div class="compare-controls"><label class="field"><span class="label">View</span><select id="compare-view" class="input">${PHOTO_VIEWS.map(x=>`<option value="${x}" ${x===compareView?'selected':''}>${x}</option>`).join('')}</select></label><label class="field"><span class="label">Before</span><select id="compare-first" class="input" ${pairs.length<2?'disabled':''}>${choices}</select></label><label class="field"><span class="label">After</span><select id="compare-second" class="input" ${pairs.length<2?'disabled':''}>${choices}</select></label></div>
 <div id="compare-result" class="compare-mount"></div><p class="hint">Images are fitted to equal frames. For true like-for-like positioning, use the camera guide.</p></section></section>`;
}
function latestReferencePhoto(view){return [...state.photos].filter(p=>p.view===view&&photoUrls.has(p.id)).sort((a,b)=>b.date.localeCompare(a.date))[0]||null;}
function updateGuideReference(){const ghost=$('#guide-ghost'),note=$('#guide-reference-note');if(!ghost)return;const ref=latestReferencePhoto(guideView);ghost.hidden=!ref;ghost.src=ref?photoUrls.get(ref.id):'';if(note)note.textContent=ref?`Overlay: your ${dateDisplay(ref.date)} ${guideView.toLowerCase()} photo`:'No previous photo for this angle, use the framing guides.';}
async function stopGuideCamera(){if(guideStream){guideStream.getTracks().forEach(track=>track.stop());guideStream=null;}}
async function startGuideCamera(){
 if(modal?.type!=='photo-guide')return;
 const status=$('#guide-status'),video=$('#guide-video');if(!video)return;
 updateGuideReference();
 if(!navigator.mediaDevices?.getUserMedia){if(status)status.textContent='Camera access is not available here. Use Upload photo instead.';return;}
 if(status)status.textContent='Opening your camera…';
 try{
  await stopGuideCamera();
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:1706}},audio:false});
  if(modal?.type!=='photo-guide'){stream.getTracks().forEach(t=>t.stop());return;}
  guideStream=stream;video.srcObject=stream;await video.play();
  if(status)status.textContent='Match your shoulders, feet and distance to the ghost image.';
 }catch(err){if(status)status.textContent='Camera unavailable or permission denied. You can still upload a photograph.';console.warn('Camera guide:',err);}
}
async function savePhotoBlob(blob,date,view){
 const id=uid();await putPhoto(id,blob);photoUrls.set(id,URL.createObjectURL(blob));
 state.photos.push({id,date,view,capturedAt:new Date().toISOString(),cloudPath:null});
 bodyPanel='photos';state.lastBodyPanel='photos';modal=null;await persist();render();notify('Photo saved. Private, on-device, yours.');
}
async function captureGuidePhoto(){
 const video=$('#guide-video');if(!guideStream||!video?.videoWidth)throw Error('Camera not ready. Please wait or upload instead.');
 guideDate=$('#guide-date')?.value||today();guideView=$('#guide-view')?.value||'Front';
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=1200;
 const w=video.videoWidth,h=video.videoHeight,ratio=Math.max(900/w,1200/h);
 const ww=w*ratio,hh=h*ratio;canvas.getContext('2d').drawImage(video,(900-ww)/2,(1200-hh)/2,ww,hh);
 const blob=await new Promise((resolve,reject)=>canvas.toBlob(x=>x?resolve(x):reject(Error('Camera photo failed')),'image/jpeg',.85));
 await stopGuideCamera();await savePhotoBlob(blob,guideDate,guideView);haptic('success');
}
function photoGuideView(){
 return `<div class="modal-shade" data-action="close-modal"><div class="modal photo-guide-modal"><div class="modal-title"><div><div class="eyebrow">FRAME IT RIGHT</div><h2>Guided progress photo</h2></div><button class="btn round" data-action="close-modal" aria-label="Close camera guide">${svg('x')}</button></div>
 <div class="field-row"><label class="field"><span class="label">View</span><select class="input" id="guide-view">${PHOTO_VIEWS.map(v=>`<option ${v===guideView?'selected':''}>${v}</option>`).join('')}</select></label><label class="field"><span class="label">Date</span><input id="guide-date" type="date" class="input" value="${guideDate}"/></label></div>
 <div class="camera-stage"><video id="guide-video" autoplay playsinline muted></video><img id="guide-ghost" class="camera-ghost" alt="Your previous pose alignment guide" hidden/><div class="camera-guidelines" aria-hidden="true"><span></span><span></span><span></span></div><div class="camera-foot-mark" aria-hidden="true">Feet on the lower line · camera at a consistent height</div></div>
 <p id="guide-reference-note" class="hint"></p><p class="hint" id="guide-status">Checking camera access…</p>
 <div class="row wrap"><button class="btn primary" data-action="take-guided-photo">${svg('camera','tiny-icon')} Capture</button><button class="btn" data-action="photo-upload-mode">Choose existing image</button></div>
 <p class="hint">Camera preview stays on this device. Your older photo is an on-screen alignment guide and is not added to the captured image.</p></div></div>`;
}
function updateCompare(){
 const where=$('#compare-result');if(!where)return;
 const photos=[...state.photos].filter(p=>p.view===compareView).sort((a,b)=>a.date.localeCompare(b.date));
 const before=$('#compare-first'),after=$('#compare-second');if(!before||!after)return;
 if(photos.length<2){where.innerHTML='<p class="muted small">Add two photos from different dates with the same view to compare them.</p>';return;}
 let a=state.photos.find(p=>p.id===before.value)||photos[0],b=state.photos.find(p=>p.id===after.value)||photos[photos.length-1];
 if(a.id===b.id){a=photos[0];b=photos[photos.length-1];}
 before.value=a.id;after.value=b.id;
 const u1=photoUrls.get(a.id),u2=photoUrls.get(b.id);
 if(!u1||!u2){where.innerHTML='<p class="muted small">One of these photos is unavailable offline.</p>';return;}
 where.innerHTML=`<div class="compare-head"><span>${dateDisplay(a.date)}</span><span>${dateDisplay(b.date)}</span></div><div class="photo-compare-stage" aria-label="Before and after photo slider"><img class="compare-photo" src="${u2}" alt="After photograph"/><div id="compare-before-layer" class="compare-before-layer"><img class="compare-photo" src="${u1}" alt="Before photograph"/></div><div class="compare-handle" id="compare-handle"></div></div><label class="label" for="compare-range">Slide to reveal your progress</label><input id="compare-range" class="input-compare-range" type="range" min="0" max="100" value="50" aria-label="Reveal before or after photo"/>`;
}
function captureMeasureInput(){const input=document.getElementById('measure-input');if(input&&modal?.type==='measure-wizard')modal.values[input.dataset.mwKey]=input.value;}
function focusMeasureInput(){requestAnimationFrame(()=>document.getElementById('measure-input')?.focus({preventScroll:true}));}
// Floating quick-add. Body and Nutrition fan out labelled shortcuts; Workouts adds a plan.
// Plans someone made themselves stay visible in every mode.
function isCustomPlan(t){return String(t?.id||'').startsWith('custom-');}
function quickAddOptions(){
 if(tab==='body')return [
  {action:'add-weight',label:'Weight',icon:'scale',tone:'water'},
  {action:'add-measurement',label:'Measurements',icon:'tape',tone:'accent'},
  {action:'add-photo',label:'Progress photo',icon:'camera',tone:'protein'}];
 if(tab==='nutrition')return [
  {action:'quick-food',mode:'search',label:'Search food',icon:'search',tone:'accent'},
  {action:'quick-food',mode:'barcode',label:'Scan barcode',icon:'barcode',tone:'water'},
  {action:'quick-food',mode:'photo',label:'Snap a photo',icon:'camera',tone:'protein'},
  {action:'quick-recent',label:'Recent foods',icon:'history',tone:'carb'}];
 return [];
}
function quickAddHtml(){
 const above=state.session?'above-workout':'';
 // An open plan row has its own Start and Edit buttons, so the floating + steps aside.
 if(tab==='workouts'&&typeof planExpandedId!=='undefined'&&planExpandedId)return '';
 if(tab==='workouts')return `<div class="plan-fab-cluster history-action-cluster ${above}"><button type="button" class="quick-fab" data-action="create-template" aria-label="Add a workout" title="Add a workout">${svg('plus')}<span class="quick-fab-label">Workout</span></button></div>`;
 // v3.30: an empty Body page already has its own big Add button, so skip the floating one.
 if(tab==='body'&&!state.weights?.length&&!(state.measurements||[]).length&&!(state.photos||[]).length)return '';
 const opts=quickAddOptions(),label=tab==='body'?'Add':'Food';
 const mealChip=tab==='nutrition'?`<button type="button" class="fan-meal" data-action="fan-meal">Adding to ${escapeHtml(foodMeal)} · change</button>`:'';
 return `${fanOpen?'<button type="button" class="fan-shade" data-action="fan-toggle" aria-label="Close menu"></button>':''}<div id="${tab==='nutrition'?'food-fab-cluster':'body-fab-cluster'}" class="fan-cluster ${tab==='nutrition'?'food-fab-cluster':''} history-action-cluster ${above} ${fanOpen?'is-open':''}">
 ${fanOpen?`<div class="fan-menu" role="menu" aria-label="${tab==='body'?'Add to Body':'Add food'}">${mealChip}${opts.map(o=>`<button type="button" role="menuitem" class="fan-option tone-${o.tone}" data-action="${o.action}"${o.mode?` data-mode="${o.mode}"`:''}><span class="fan-icon">${svg(o.icon,'tiny-icon')}</span>${escapeHtml(o.label)}</button>`).join('')}</div>`:''}
 <button id="${tab==='nutrition'?'food-fab-button':'body-fab-button'}" type="button" class="quick-fab fan-main" data-action="fan-toggle" aria-expanded="${fanOpen}" aria-label="${fanOpen?'Close menu':tab==='body'?'Add weight, measurements or a photo':'Add food'}">${svg('plus')}<span data-dyn="fan-${tab}" class="quick-fab-label">${fanOpen?'Close':label}</span></button></div>`;
}
function measureUnit(){return state.preferences?.measureUnit==='cm'?'cm':'in';}
function bodyView(){
 const tabs=`<div class="tab-row body-tabs" role="tablist"><button class="tab ${bodyPanel==='photos'?'':'active'}" role="tab" aria-selected="${bodyPanel!=='photos'}" data-action="body-panel" data-panel="measurements">Measurements</button><button class="tab ${bodyPanel==='photos'?'active':''}" role="tab" aria-selected="${bodyPanel==='photos'}" data-action="body-panel" data-panel="photos">Photos</button></div>`;
 const records={weights:state.weights,measurements:state.measurements};
 const body=bodyPanel==='photos'
  ?photosPanel({photos:state.photos,...records,picked:photoPicked,comparing:photoComparing,angle:photoAngle,showMeasures:photoShowMeasures,unit:measureUnit(),urlFor:id=>photoUrls.get(id)||null})
  :measurementsPanel({part:state.lastMeasurePart||'belly',...records,unit:measureUnit()});
 return `${heading('Receipts.','The mirror lies. The tape measure does not.')}${tabs}${body}`;
}

function safeRedrawForCatalogue(){
 // Never interrupt a workout, open editor, camera or confirmation dialog.
 if(!state||modal||confirmation||state.session&&!state.session.minimized)return;
 if(['nutrition','workouts','settings'].includes(tab))render();
}
function applyPublishedCatalogue(data,status){
 onlineCatalog=validateOnlineCatalogue(data);
 applyOnlineFoodCatalogue([...SUPPLEMENTAL_RECIPE_ESTIMATES,...onlineCatalog.foods]);
 onlineStatus=status;onlineError='';
 safeRedrawForCatalogue();
}
async function updatePublishedCatalogue({showFeedback=false}={}){
 if(onlineBusy)return;
 onlineBusy=true;onlineStatus='Refreshing';onlineError='';
 if(showFeedback)safeRedrawForCatalogue();
 try{
  const incoming=await refreshOnlineCatalogue();
  applyPublishedCatalogue(incoming,'Connected');
  if(showFeedback)notify('Catalogue refreshed: '+incoming.foods.length+' foods and '+incoming.workouts.length+' plans.');
 }catch(error){
  onlineStatus=onlineCatalog.foods.length||onlineCatalog.workouts.length?'Offline copy':'Bundled offline';
  onlineError=String(error?.message||'Catalogue could not be refreshed.').slice(0,160);
  safeRedrawForCatalogue();
  if(showFeedback)notify('Update unavailable. Offline data is still available.');
 }finally{onlineBusy=false;if(showFeedback)safeRedrawForCatalogue();}
}
async function startOnlineCatalogue(){
 try{
  const cached=await loadCachedOnlineCatalogue();
  if(cached)applyPublishedCatalogue(cached,'Saved offline copy');
 }catch{}
 void updatePublishedCatalogue();
}
function publishedWorkoutEntry(plan){
 return state.templates.find(t=>t.id===plan.id||t.onlineSourceId===plan.id);
}
function publishedWorkoutChanged(plan,local){
 return !local||local.name!==plan.name||local.subtitle!==plan.subtitle||
  JSON.stringify(local.items)!==JSON.stringify(plan.items);
}
function onlineWorkoutLibraryView(){
 if(!onlineCatalog.workouts.length)return '';
 const changes=onlineCatalog.workouts.filter(plan=>publishedWorkoutChanged(plan,publishedWorkoutEntry(plan)));
 return `<details class="online-workout-library">
  <summary>Cloudflare workout catalogue · ${onlineCatalog.workouts.length} plans
   <span>${changes.length} ${changes.length===1?'addition or update':'additions or updates'} available</span></summary>
  <p class="hint">Browse centrally updated plans. Adding or replacing one requires your approval. Past sessions and active workouts stay unchanged.</p>
  ${changes.length?'<div class="online-workout-grid">':''}
  ${changes.map(plan=>{
   const existing=publishedWorkoutEntry(plan);
   return `<div class="card online-workout-option"><div><b>${escapeHtml(plan.name)}</b>
     <div class="small muted">${plan.items.length} exercises · ${escapeHtml(planSubtitle(plan.subtitle))}</div></div>
     <button type="button" class="btn ${existing?'':'primary'}" data-action="online-workout-import" data-id="${escapeHtml(plan.id)}">${existing?'Review update':'Add to my plans'}</button>
    </div>`;
  }).join('')||'<p class="small muted">Your current plans match the published catalogue.</p>'}
  ${changes.length?'</div>':''}
 </details>`;
}
function workoutView(){
 if(historyPanel==='workouts')return workoutHistoryHtml(state.workoutHistory,{external:state.externalWorkouts||[]});
 const activeSession=state.session;
 if(activeSession&&!activeSession.minimized)return activeWorkoutView();
 const recent=[...state.workoutHistory].reverse().slice(0,5);
 return `${heading('Workouts','',historyHeaderButton('workouts'))}
 ${state.fitnessMode==='basic'&&state.basicProgramme?`<div class="card stack basic-programme-card"><b>Your four-week programme · ${escapeHtml(state.basicProgramme.title)}</b><p class="small muted">${state.basicProgramme.days} sessions each week · Suggested: ${state.basicProgramme.daysOfWeek.map(d=>escapeHtml(d)).join(', ')}. Move days to suit your schedule.</p><p class="small muted">${escapeHtml(state.basicProgramme.description)}</p><details><summary>Four-week progression</summary>${state.basicProgramme.progression.map(p=>`<p class="small muted">${escapeHtml(p)}</p>`).join('')}</details><button type="button" class="btn" data-action="basic-profile">Edit my Basic plan</button></div>`:''}
 ${activeSession?`<div class="card row space active-session-notice"><div><b>${escapeHtml(activeSession.name)} is in progress</b><div class="small muted"><span class="elapsed">${elapsed(activeSession.startedAt)}</span> elapsed · your sets are saved</div></div><button class="btn primary" data-action="resume-workout">Continue</button></div>`:''}
 ${renderWorkoutList({plans:visiblePlans(),history:state.workoutHistory,session:activeSession,query:planQuery,filter:planFilter,expandedId:planExpandedId,icon:name=>svg(name,'tiny-icon'),afterNext:weeklyMusclesHtml(state.workoutHistory,today())})}
 ${state.fitnessMode==='basic'?'':onlineWorkoutLibraryView()}
  <div class="section-head"><h2 class="section-title">Recent sessions</h2></div><div class="card">${recent.length?recent.map(w=>`<div class="list-entry"><div class="list-icon">${svg('check')}</div><div style="flex:1"><b>${escapeHtml(w.name)}</b><div class="small muted">${dateDisplay(w.date)} · ${w.sets} working sets</div></div><span class="strong">${w.durationMin} min</span></div>`).join(''):'<p class="muted small">No sessions yet. The barbell is patient, but not that patient.</p>'}</div>`;
}

function elapsed(ts){const secs=Math.max(0,Math.floor((Date.now()-ts)/1000));return `${Math.floor(secs/60)}:${String(secs%60).padStart(2,'0')}`;}
function restLeft(){let r=state.session?.rest;return r?(r.paused?Math.ceil(r.remainingMs/1000):Math.max(0,Math.ceil((r.endsAt-Date.now())/1000))):0;}
function clock(seconds){return `${String(Math.floor(Math.max(0,seconds)/60)).padStart(2,'0')}:${String(Math.max(0,seconds)%60).padStart(2,'0')}`;}
// "Foundation A · Lose fat & build muscle" shows as a short title with the goal above it.
function workoutNameParts(name=''){const parts=String(name).split(' · ');return parts.length>1?[parts[0],parts.slice(1).join(' · ')]:[String(name),''];}
// Your most recent completed sets for this exercise, from any earlier workout.
let lastTimeCache={size:-1,map:new Map()};
function lastTimeFor(name){
 if(lastTimeCache.size!==state.workoutHistory.length){
  const map=new Map();
  for(const w of state.workoutHistory)for(const ex of w.exercises||[]){
   const done=(ex.sets||[]).filter(x=>x.done&&(n(x.kg)>0||n(x.reps)>0));
   if(done.length)map.set(ex.name,done);
  }
  lastTimeCache={size:state.workoutHistory.length,map};
 }
 return lastTimeCache.map.get(name)||null;
}
function lastTimeLine(e){
 const sets=lastTimeFor(e.name);if(!sets)return '';
 const unit=e.unit==='seconds'?' s':e.unit==='minutes'?' min':'';
 const f=v=>String(+n(v).toFixed(2)); // keeps 22.5 kg as 22.5
 const kgs=[...new Set(sets.map(x=>n(x.kg)))];
 const text=kgs.length===1&&kgs[0]>0?`${f(kgs[0])} kg × ${sets.map(x=>f(x.reps)+unit).join(', ')}`:sets.map(x=>(n(x.kg)>0?f(x.kg)+' kg × ':'')+f(x.reps)+unit).join(', ');
 return `<span class="last-time">Last time: ${escapeHtml(text)}${nextWeightHint(e)}</span>`;
}
// Next-weight suggestion from last session. Sessions saved before v3.8 use the plan's reps as the target.
function nextWeightFor(e){
 const last=lastTimeFor(e.name);if(!last)return null;
 const target=n(e.targetReps)||Math.max(0,...e.sets.map(x=>n(x.reps)));
 return suggestNext(last,{target,unit:e.unit||'reps'});
}
function nextWeightHint(e){const s=nextWeightFor(e);if(s?.kind==='add')return ` · <b class="next-up">↑ ${escapeHtml(String(+s.kg.toFixed(2)))} kg</b>`;if(s?.kind==='more')return ` · <b class="next-up">↑ ${escapeHtml(s.text.replace('Try ',''))}</b>`;return '';}
function nextWeightCard(e,i){
 const s=nextWeightFor(e);if(!s)return '';
 const todo=setsToChange(e,s);
 const useLabel=s.kind==='more'?`Use ${+s.reps.toFixed(2)}${s.unit==='seconds'?' s':s.unit==='minutes'?' min':' reps'}`:`Use ${+s.kg.toFixed(2)} kg`;
 const action=todo.length?`<button type="button" class="btn next-weight-use" data-action="apply-next-weight" data-index="${i}">${escapeHtml(useLabel)}</button>`:`<span class="next-weight-set">${svg('check','tiny-icon')} Set</span>`;
 return `<div class="next-weight ${s.kind}"><div><b>${escapeHtml(s.text)}</b><span>${escapeHtml(s.why)}</span></div>${action}</div>`;
}
function musclePageView(s){return `<div class="muscle-page"><button type="button" class="btn history-back" data-action="close-muscle-focus">← Back to workout</button><div class="top"><div class="workout-title-block"><div class="eyebrow">TODAY'S WORKOUT</div><h1 class="page-title">${escapeHtml(s.name)}</h1></div></div>${renderMuscleFocus(s.exercises)}</div>`;}
function activeWorkoutView(){const s=state.session;if(!s) return workoutView();if(musclePage)return musclePageView(s);const giantGroups=getGiantGroups(s),roundMode=giantGroups.length>0&&s.giantView!=='detailed';const total=s.exercises.reduce((acc,e)=>acc+e.sets.length,0),completed=s.exercises.reduce((acc,e)=>acc+e.sets.filter(x=>x.done).length,0);return `<header class="workout-scroll-header wk-head" aria-label="Workout controls"><button class="btn round wk-head-btn" data-action="minimise-workout" aria-label="Minimise workout" title="Minimise">${svg("minimise","tiny-icon")}</button><div class="wk-head-title"><b>${escapeHtml(s.name)}</b><span class="workout-header-progress"><span class="elapsed">${elapsed(s.startedAt)}</span> · ${completed} of ${total} sets${liveHeartRate(s)?` · <span class="wear-hr" aria-label="Heart rate from your watch">♥ ${liveHeartRate(s)}</span>`:''}</span></div><details class="wk-menu"><summary class="btn round wk-head-btn" aria-label="More workout options" title="More">⋯</summary><div class="wk-menu-list" role="menu"><button type="button" role="menuitem" data-action="add-session-exercise">${svg('plus','tiny-icon')} Add exercise</button><button type="button" role="menuitem" data-action="finish-workout">${svg('check','tiny-icon')} Finish workout</button><button type="button" role="menuitem" class="danger" data-action="discard-workout">${svg('trash','tiny-icon')} Discard workout</button></div></details></header><div class="workout-progress" style="margin:0 0 17px">${progress(completed,total)}</div>${warmupView(s)}${giantGroups.length?`<div class="giant-view-toggle wk-seg" role="group" aria-label="Workout view"><button class="${roundMode?'on':''}" data-action="giant-view" data-mode="rounds" aria-pressed="${roundMode}">Rounds</button><button class="${!roundMode?'on':''}" data-action="giant-view" data-mode="detailed" aria-pressed="${!roundMode}">Detailed</button></div>`:''}${s.instructions&&!roundMode?`<details class="giant-coach-notes"><summary>${String(s.templateId||'').startsWith('fts-')?'Coach notes from FTS':'Coach notes'} · Tap to expand</summary><p>${escapeHtml(s.instructions)}</p></details>`:''}${!roundMode?groupBreakCard(s):''}${!roundMode?renderMuscleFocusLink(s.exercises):''}${roundMode?renderGiantSetView(s,{picture:cardPicture,hint:e=>lastTimeLine(e),workoutNotes:s.instructions||''}):''}${!roundMode?s.exercises.map((e,i)=>{const open=exerciseOpen===i;const done=e.sets.every(x=>x.done);return `<div class="workout-card ${done?'completed':''} ${open?'is-open':''}" data-ex-card="${i}"><button class="workout-head" data-action="expand-exercise" data-index="${i}"><span class="workout-num">${done?svg('check'):i+1}</span><span style="flex:1"><b>${escapeHtml(e.name)}</b><span class="small muted" style="display:block">${e.targetLabel?escapeHtml(e.targetLabel)+" · ":""}${e.sets.filter(x=>x.done).length}/${e.sets.length} complete${e.ref?" · "+escapeHtml(e.ref):""}</span>${lastTimeLine(e)}</span>${svg('chevron','sm-icon')}</button>${open?`<div class="workout-inner"><div class="divider" style="margin-top:0"></div>${nextWeightCard(e,i)}<div class="set-grid set-head"><span>Set</span><span>kg</span><span>${e.unit==='seconds'?'Sec':e.unit==='minutes'?'Min':'Reps'}</span><span>Done</span></div>${e.sets.map((set,j)=>`<div class="set-grid"><b style="text-align:center">${j+1}</b>${hidesWeight(e)?`<button type="button" class="set-bw" data-action="show-weight" data-ex="${i}" aria-label="Bodyweight. Tap to add weight">BW</button>`:`<input class="input set-input" aria-label="Weight for set ${j+1}" data-setfield="kg" data-ex="${i}" data-set="${j}" type="number" inputmode="decimal" min="0" step="0.5" value="${n(set.kg)>0?escapeHtml(set.kg):''}" placeholder="—"/>`}<input class="input set-input" aria-label="${e.unit==='seconds'?'Seconds':e.unit==='minutes'?'Minutes':'Repetitions'} for set ${j+1}" data-setfield="reps" data-ex="${i}" data-set="${j}" type="number" inputmode="numeric" min="0" step="1" value="${n(set.reps)>0?escapeHtml(set.reps):''}"/><button class="set-done ${set.done?'done':''}" data-action="tick-set" data-ex="${i}" data-set="${j}" aria-label="${set.done?'Unmark':'Complete'} set ${j+1}">${svg('check','sm-icon')}</button></div>`).join('')}<div class="workout-footer"><span class="small muted">Rest ${clock(e.restSeconds)}</span><span class="row"><button class="btn ghost" data-action="rest-setting" data-index="${i}">${svg('timer','tiny-icon')} Edit</button><button class="btn ghost" data-action="add-set" data-index="${i}">${svg('plus','tiny-icon')} Set</button></span></div>${cardPicture(e.name,i)}<div class="exercise-actions compact"><button class="btn" data-action="exercise-video" data-index="${i}">${svg('play','tiny-icon')} Demo</button><button class="btn" data-action="swap-exercise" data-index="${i}">${svg('swap','tiny-icon')} Swap</button><button class="btn" data-action="exercise-notes" data-index="${i}">${svg('edit','tiny-icon')} Notes</button><button class="btn danger icon-only" data-action="remove-session-exercise" data-index="${i}" aria-label="Remove ${escapeHtml(e.name)} from this workout" title="Remove">${svg('trash','tiny-icon')}</button></div>${e.notes?`<p class="hint">Note: ${escapeHtml(e.notes)}</p>`:''}</div>`:''}</div>`}).join(''):''}<button class="btn block add-current-exercise" data-action="add-session-exercise">${svg('plus','tiny-icon')} Add exercise to this workout</button><div class="card"><div class="row space"><div><b>Done and dusted?</b><div class="small muted">Every completed set goes on the board.</div></div><button class="btn primary" data-action="finish-workout">Finish workout</button></div></div>`;}
function settingsSectionHeading(icon,title,description){
 return `<header class="settings-section-head"><span class="settings-section-icon" aria-hidden="true">${svg(icon,'tiny-icon')}</span><span class="settings-section-text"><h2>${title}</h2><p>${description}</p></span></header>`;
}
// Settings opens as a short menu. Each row shows a live summary and opens its own page.
// v3.19 equipment profiles: places you train and the kit at each.
function ensurePlaces(){if(!Array.isArray(state.places)||!state.places.length){const d=defaultPlaces(state.fitnessProfile?.equipment||'gym');state.places=d.places;state.activePlace=d.active;}if(!state.places.some(p=>p.id===state.activePlace))state.activePlace=state.places[0].id;return state.places;}
function currentKit(){ensurePlaces();return activeKit(state);}
function currentPlace(){ensurePlaces();return state.places.find(p=>p.id===state.activePlace);}
function kitNote(name,index){
 const missing=missingKit(name,currentKit());if(!missing.length)return '';
 return `<div class="kit-note" role="note"><span>Needs ${escapeHtml(missing.join(' and ').toLowerCase())}, which ${escapeHtml(currentPlace()?.name||'this place')} doesn't have.</span><button type="button" class="btn ghost" data-action="swap-exercise" data-index="${index}">Swap</button></div>`;
}
const cardPicture=(name,index)=>kitNote(name,index)+exercisePicture(name,index);
function equipmentPageHtml(){
 const places=ensurePlaces();
 return `<section id="settings-equipment" class="settings-section settings-page-body"><p class="small muted">Tell Recomp what kit each place has. Swaps then only suggest exercises that fit, and exercises that need missing kit get flagged during a workout.</p>
 ${places.map(p=>`<div class="card place-card ${p.id===state.activePlace?'is-active':''}"><div class="place-head"><b>${escapeHtml(p.name)}</b>${p.id===state.activePlace?'<span class="place-badge">Training here</span>':`<button type="button" class="btn ghost" data-action="set-place" data-place="${escapeHtml(p.id)}">Train here</button>`}</div>
  <div class="kit-grid">${KIT.map(([k,label])=>`<label class="kit-chip"><input type="checkbox" data-kit-place="${escapeHtml(p.id)}" data-kit="${k}" ${p.kit.includes(k)?'checked':''}/><span>${escapeHtml(label)}</span></label>`).join('')}</div>
  ${places.length>1?`<button type="button" class="btn ghost small-btn" data-action="delete-place" data-place="${escapeHtml(p.id)}">Remove ${escapeHtml(p.name)}</button>`:''}</div>`).join('')}
 <form id="place-add-form" class="you-add-form"><input class="input" name="place" maxlength="30" placeholder="Add a place, such as Hotel gym" required aria-label="New place name"/><button type="submit" class="btn primary">Add</button></form></section>`;
}
const SETTINGS_PAGES=Object.freeze([
 {id:'account',icon:'user',title:'Account',desc:'Sign-in and how you train.'},
 {id:'targets',icon:'chart',title:'Daily targets',desc:'Your nutrition and activity goals.'},
 {id:'reminders',icon:'bell',title:'Reminders',desc:'Water, meal logging and workout alarms.'},
 {id:'routine',icon:'dumbbell',title:'Activity & routine',desc:'Daily tasks, steps and Health Connect.'},
 {id:'appearance',icon:'sun',title:'Look & feel',desc:'Theme, sounds and vibration.'},
 {id:'connected',icon:'walk',title:'Connected apps',desc:'Health Connect and your Galaxy Watch.'},
 {id:'permissions',icon:'check',title:'Permissions',desc:'What Recomp can use on this phone, and why.'},
 {id:'equipment',icon:'dumbbell',title:'Equipment',desc:'Where you train and the kit you have.'},
 {id:'data',icon:'cloud',title:'Data & backup',desc:'Backups, imports, cloud sync and credits.'}
]);
let settingsPage=null;
let recapMonth=null;
let youEditing=false,homeEditing=false;
function hasPersonalData(){return state.workoutHistory.length+state.food.length+state.weights.length+state.photos.length>0;}
function backupStatusHtml(){
 const age=backupAge(state.lastExportAt);
 const where=nativeFileSharing()?'Recomp opens the share sheet so you can save the file to Drive, Files or email.':'The file downloads to this device.';
 return `<div class="backup-status${age.due&&hasPersonalData()?' due':''}"><b>${escapeHtml(age.text)}</b><span>${age.due&&hasPersonalData()?'Your records only live on this phone unless you back them up. ':''}${where}</span></div>`;
}
function settingsSummary(id,{clerkUser,ses}){
 const g=state.goals;
 if(id==='account')return clerkUser?(clerkUser.name||clerkUser.email||'Signed in'):'Guest · records stay on this phone';
 if(id==='targets')return `${num(g.calories)} kcal · ${num(g.protein)} g protein · ${num(g.steps)} steps`;
 if(id==='reminders')return reminderSummary(state.reminders);
 if(id==='routine')return `${state.tasks.length} daily task${state.tasks.length===1?'':'s'}`;
 if(id==='appearance'){const t=themeChoice();return paletteById(paletteChoice()).name+' · '+(t==='system'?'follows your phone':t==='dark'?'dark':'light');}
 if(id==='connected'){if(!isNativeApp())return 'In the Android app';if(!nativeStatus)return '';const on=[nativeStatus.health?.connected&&'Health Connect',nativeStatus.watch?.connected&&'Watch'].filter(Boolean);return on.length?on.join(' · '):'Nothing connected yet';}
 if(id==='permissions'){if(!isNativeApp())return 'In the Android app';if(!nativeStatus)return '';const list=stepsFor(nativeStatus),on=list.filter(x=>x.done(nativeStatus)).length;return `${on} of ${list.length} on`;}
 if(id==='data'){const age=backupAge(state.lastExportAt);return ses?'Cloud backup on':hasPersonalData()&&age.due?`${age.text} · back up now`:age.text;}
 return '';
}
// ---------- v3.23 Connected apps and Permissions (APK) ----------
const isNativeApp=()=>Boolean(window.Capacitor?.isNativePlatform?.());
let nativeStatus=null,nativeStatusBusy=false;
async function refreshNativeStatus(){
 if(!isNativeApp()||nativeStatusBusy)return;
 nativeStatusBusy=true;
 try{nativeStatus=await readPermissionStatus();}catch(e){console.warn('Status unavailable:',e);}finally{nativeStatusBusy=false;}
 if(tab==='settings')render();
}
const statusPill=(text,tone)=>`<span class="conn-pill ${tone}">${escapeHtml(text)}</span>`;
function lastHealthSync(){
 const rows=(state.activity||[]).filter(x=>x.source==='Health Connect').sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 if(!rows.length)return 'Not synced yet';
 const d=rows[0].date;return d===today()?'Last synced today':`Last synced ${dateDisplay(d)}`;
}
function androidOnlyCard(what){return `<div class="card conn-card"><p class="small muted" style="margin:0">${what} work in the Recomp Android app. On the website you can still enter steps and active calories yourself.</p><button class="btn" data-action="activity">${svg('pencil','tiny-icon')} Enter steps &amp; active calories</button></div>`;}
function connectedAppsHtml(){
 if(!isNativeApp())return `<section class="settings-section settings-page-body">${androidOnlyCard('Connected apps')}</section>`;
 const st=nativeStatus;
 if(!st)return `<section class="settings-section settings-page-body"><div class="card"><p class="small muted">Checking connections…</p></div></section>`;
 const h=st.health||{},w=st.watch||{};
 const hState=!h.available&&!h.needsUpdate?['Not available','off']:h.needsUpdate?['Needs update','warn']:h.connected?['Connected','on']:(h.granted||[]).length?['Some data off','warn']:['Not connected','off'];
 const extrasMissing=h.connected&&['weight','heartRate','workouts','sleep'].some(k=>!(h.granted||[]).includes(k));
 const reads=[['steps','Steps'],['activeCalories','Active calories'],['weight','Weight'],['heartRate','Heart rate'],['workouts','Workouts from other apps'],['sleep','Sleep']].map(([k,l])=>`<li class="${(h.granted||[]).includes(k)?'on':''}">${permissionIcon('check')}<span>${l}</span></li>`).join('');
 return `<section class="settings-section settings-page-body">
 <div class="card conn-card"><div class="conn-head"><span class="conn-icon">${permissionIcon('heart')}</span><div><b>Health Connect</b><small>Also brings in Samsung Health and Google Fit data</small></div>${statusPill(hState[0],hState[1])}</div>
  <ul class="conn-reads">${reads}</ul>
  <p class="small muted conn-meta">Read-only. ${escapeHtml(lastHealthSync())}.</p>
  ${extrasMissing?`<p class="small conn-meta">New: Recomp can also read your weight, heart rate, sleep and workouts from other apps. Tap Allow more to choose.</p>`:''}<div class="conn-actions">${h.connected?`<button class="btn primary" data-action="refresh-steps">${svg('refresh','tiny-icon')} Sync now</button>${extrasMissing?`<button class="btn" data-action="hc-connect">Allow more</button>`:''}`:`<button class="btn primary" data-action="hc-connect">${h.needsUpdate?'Update Health Connect':'Connect'}</button>`}
  ${h.available?`<button class="btn" data-action="hc-manage">Manage permissions</button>`:''}
  ${h.connected||(h.granted||[]).length?`<button class="btn ghost danger" data-action="hc-disconnect">Disconnect</button>`:''}</div></div>
 <div class="card conn-card"><div class="conn-head"><span class="conn-icon">${permissionIcon('watch')}</span><div><b>Galaxy Watch</b><small>Workout, rest countdown and heart rate on your wrist</small></div>${statusPill(w.connected?'Connected':'Not connected',w.connected?'on':'off')}</div>
  <p class="small muted conn-meta">${w.connected?`Paired with ${escapeHtml((w.names||[]).join(', ')||'your watch')}. Start a workout on the phone and it appears on the watch.`:'Install the Recomp watch app on your Galaxy Watch and keep it paired in the Galaxy Wearable app.'}</p>
  <div class="conn-actions"><button class="btn" data-action="native-status-refresh">${svg('refresh','tiny-icon')} Check again</button></div></div>
 </section>`;
}
function permissionsPageHtml(){
 if(!isNativeApp())return `<section class="settings-section settings-page-body">${androidOnlyCard('Phone permissions')}</section>`;
 const st=nativeStatus;
 if(!st)return `<section class="settings-section settings-page-body"><div class="card"><p class="small muted">Checking permissions…</p></div></section>`;
 const rows=stepsFor(st).map(p=>{const ok=Boolean(p.done(st));return `<div class="perm-row ${ok?'on':''}"><span class="conn-icon">${permissionIcon(p.icon)}</span><div class="perm-row-copy"><b>${escapeHtml(p.title)}</b><small>${escapeHtml(p.why)}</small></div>
  ${ok?(p.id==='watch'?statusPill('On','on'):`<button class="btn ghost" data-action="perm-manage" data-id="${p.id}">On · Manage</button>`):`<button class="btn" data-action="perm-ask" data-id="${p.id}">${p.settings&&p.id!=='watch'?'Open settings':p.id==='watch'?'Check again':'Allow'}</button>`}</div>`;}).join('');
 return `<section class="settings-section settings-page-body"><div class="card perm-card">${rows}</div><button class="btn block" data-action="perm-setup">Walk me through it again</button></section>`;
}
function settingsView(){
 const cfg=cloud.getConfig(),ses=cloud.getSession(),clerkUser=getClerkAccount(),clerkReady=isClerkLoginAvailable(),clerkDev=isClerkDevelopmentMode();
 const pages={
  connected:connectedAppsHtml(),
  permissions:permissionsPageHtml(),
  equipment:equipmentPageHtml(),
  account:`<section id="settings-account" class="settings-section settings-page-body">
<div class="card fitness-mode-settings"><b>Training experience</b><p class="small muted">${state.fitnessMode==='basic'?(state.basicProgramme?'Basic: '+state.basicProgramme.title+' · '+state.basicProgramme.days+' days/week':'Basic: Full Body A & B · set up your programme'):'Advanced: your own programme and nutrition targets'}</p><div class="row wrap"><button type="button" class="btn" data-action="switch-fitness-mode">Switch mode</button>${state.fitnessMode==='advanced'?'<button type="button" class="btn" data-action="fitness-profile">Edit my profile</button>':'<button type="button" class="btn" data-action="basic-profile">'+(state.basicProfile?'Edit Basic profile &amp; plan':'Set up Basic programme')+'</button>'}<button type="button" class="btn" data-action="personal-plan-upload">Import AI plan</button></div><p class="small muted">Made a plan with your AI coach? Import its recomp-plan.json file here any time to set up your workouts and targets.</p></div>
<div class="card settings-account-card">${clerkDev?'<div class="auth-dev-notice" role="note"><b>Development mode · test sign-in</b><span>Clerk Google login is for testing, not production. Signing in does not back up or transfer your Recomp data. You can always stay a guest.</span></div>':''}<div class="row space"><b>${clerkUser?'Signed in as '+escapeHtml(clerkUser.name||clerkUser.email||'Google account'):'Guest mode'}</b><span class="pill">${clerkUser?(clerkDev?'Development account':'Signed in'):clerkReady?(clerkDev?'Development mode':'Clerk ready'):'Guest access'}</span></div>${clerkUser?.email?`<p class="small muted">${escapeHtml(clerkUser.email)}</p>`:''}<p class="small muted">Google sign-in through Clerk is optional and separate from cloud backup. All your saved workouts and meals remain on this device unless you explicitly choose a backup.</p><div class="row wrap">${clerkUser?'<button class="btn" data-action="clerk-signout">Sign out</button>':clerkReady?'<button class="btn primary" type="button" data-action="clerk-login" '+(clerkSignInBusy?'disabled aria-busy="true"':'')+'>'+(clerkSignInBusy?'Signing in…':'Continue with Google')+'</button>':'<span class="pill">Google login coming later</span>'}${!getClerkKey()?'<button class="btn" data-action="clerk-setup">Set up Clerk</button>':''}</div>${!clerkReady?'<p class="hint">Google sign-in is unavailable on this GitHub Pages release until a production Clerk domain is ready. All tracking works without an account.</p>':''}${clerkSignInError?'<p class="hint" role="alert" data-clerk-login-error>'+escapeHtml(clerkSignInError)+'</p>':''}</div>
</section>`,
  targets:`<section id="settings-targets" class="settings-section settings-page-body">
${state.fitnessMode==='advanced'?personalPromptControls():''}
<div class="card settings-targets-card"><p class="small muted settings-targets-intro">Edit freely. Targets change only when you press Save goals.</p><form id="settings-goals"><div class="field-row">${[['calories','Calories (kcal)'],['protein','Protein (g)'],['carbs','Carbohydrates (g)'],['fat','Fat (g)'],['fibre','Fibre (g)'],['water','Water (ml)'],['steps','Steps']].map(([k,label])=>`<div class="field"><label class="label" for="goal-${k}">${label}</label><input class="input" id="goal-${k}" name="${k}" type="number" inputmode="numeric" min="0" step="1" required value="${escapeHtml(goalDraft?.[k] ?? state.goals[k])}"/></div>`).join('')}</div><button class="btn primary" type="submit">Save goals</button></form></div>
</section>`,
  routine:`<section id="settings-routine" class="settings-section settings-page-body">
<div class="section-head"><div><h2 class="section-title">Daily tasks</h2><div class="muted small">Build a routine that belongs to you.</div></div><button class="btn" data-action="add-task">${svg('plus','tiny-icon')} Add task</button></div><div class="card task-manager settings-tasks-card">${state.tasks.map(t=>`<div class="task-manage-row"><span class="task-manage-label">${escapeHtml(t.label)}${t.auto?'<small>Auto-linked to your logs, but you can tick manually</small>':'<small>Manually completed from the dashboard</small>'}</span>${t.auto?'<span class="pill">AUTO</span>':''}<button class="btn ghost" data-action="edit-task" data-id="${escapeHtml(t.id)}" aria-label="Edit ${escapeHtml(t.label)}">${svg('edit','tiny-icon')}</button><button class="btn ghost danger" data-action="delete-task" data-id="${escapeHtml(t.id)}" data-hold="1200" aria-label="Hold to delete ${escapeHtml(t.label)}" title="Hold to delete">${svg('trash','tiny-icon')}</button></div>`).join('')}</div>
<div class="section-head"><h2 class="section-title">Galaxy Watch and activity</h2></div><div class="card settings-activity-card"><p class="small muted">${nativeHealthAvailable()?'Health Connect is ready to request step and active calorie permissions on your Android device.':'Google Fit is being retired. Health Connect is the Android path for compatible Google Fit and Samsung Health data, but browser-only PWAs cannot read it directly.'}</p><div class="row wrap"><button class="btn" data-action="activity">${svg('pencil','tiny-icon')} Enter steps &amp; active calories</button>${nativeHealthAvailable()?'<button class="btn primary" data-action="refresh-steps">Sync from Health Connect</button>':''}</div><p class="hint">Read-only access, requested when you tap Sync. Your activity stays local unless you opt in to a cloud backup. Google sign-in never grants health permissions.</p></div>
</section>`,
  reminders:`<section id="settings-reminders" class="settings-section settings-page-body"> <div class="card settings-reminders-card">${renderReminderSettings(state.reminders,{native:nativeRemindersAvailable(),exact:exactAlarm})}</div>
</section>`,
  appearance:`<section id="settings-appearance" class="settings-section settings-page-body">
<div class="section-head"><h2 class="section-title">Appearance</h2></div><div class="card settings-appearance-card"><label class="label" for="appearance-mode">Theme</label><select class="input" id="appearance-mode" aria-label="Theme"><option value="system" ${themeChoice()==='system'?'selected':''}>Follow phone settings</option><option value="light" ${themeChoice()==='light'?'selected':''}>Day · Light</option><option value="dark" ${themeChoice()==='dark'?'selected':''}>Night · Dark</option></select><p class="small muted" style="margin-bottom:0">Use the sun and moon beside Settings to switch instantly.</p>${paletteSettingsHtml(paletteChoice(),escapeHtml)}<p class="small muted" style="margin-bottom:0">Every colour theme works in both day and night mode.</p></div>
<div class="section-head"><h2 class="section-title">Feel and sound</h2></div><div class="card stack settings-sound-card"><p class="small muted" style="margin:0">A tiny bit of feedback, just where it matters. Sound plays through your phone’s media volume. Vibration depends on Android and browser support.</p><label class="check-task"><input class="checkbox" type="checkbox" id="enable-haptics" ${state.preferences?.haptics===false?'':'checked'}/> Gentle haptics</label><label class="check-task"><input class="checkbox" type="checkbox" id="enable-water-sound" ${state.preferences?.waterSound===false?'':'checked'}/> Water sound effects</label><label class="check-task"><input class="checkbox" type="checkbox" id="enable-app-sounds" ${state.preferences?.appSounds===false?'':'checked'}/> App sound effects <span class="small muted">· taps, tasks & saves</span></label><div class="row feel-test-actions"><button class="btn" data-action="test-haptics">${svg('check','tiny-icon')} Test haptics</button><button class="btn" data-action="test-water-sound">${svg('volume','tiny-icon')} Test water sound</button><button class="btn" data-action="test-app-sound">${svg('volume','tiny-icon')} Test app sound</button></div></div>${restSoundSettingsHtml()}
</section>`,
  data:`<section id="settings-data" class="settings-section settings-page-body"><div class="card move-phone-card"><h3>Moving to a new phone or from the website?</h3><ol><li>Here, tap <b>Export backup</b> and save the file to Drive, Files or email.</li><li>Install Recomp on the new phone and open it.</li><li>On the welcome screen, tap <b>Restore a backup</b> and pick that file. Your workouts, food, weigh-ins, photos, notes, habits and theme come across, and you carry on where you left off.</li></ol><button class="btn primary block" data-action="export-backup">${svg('download','tiny-icon')} Export backup now</button></div>
${autoBackupCardHtml()}
<div class="card online-catalogue-settings">
 <div class="row space"><b>Online food &amp; workout catalogue</b><span class="pill">${escapeHtml(onlineStatus)}</span></div>
 <p class="small muted">${onlineCatalog.foods.length} online foods · ${onlineCatalog.workouts.length} workout plans · ${onlineCatalog.exercises.length} exercises</p>
 <p class="hint">Public, read-only Cloudflare D1 library. Food estimates refresh when Recomp opens and are cached offline. Workout plan updates require your confirmation. Personal diaries and photos are never uploaded here.</p>
 ${onlineError?`<p class="hint" role="status">${escapeHtml(onlineError)}</p>`:''}
 <button type="button" class="btn" data-action="online-catalogue-refresh" ${onlineBusy?'disabled':''}>Check for catalogue updates</button>
 </div>
<div class="card stack settings-data-card"><p class="small muted credits-line" style="margin:0">${escapeHtml(ART_CREDIT)} <a href="https://github.com/bryllim/workout-guide" target="_blank" rel="noopener">Workout Guide</a> · <a href="https://github.com/everkinetic/data" target="_blank" rel="noopener">Everkinetic</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a></p><p class="small muted" style="margin:0">Your personal records are saved locally in IndexedDB. Cloud sync is opt-in and uses your project. Progress photos are not sent to AI services.</p>${backupStatusHtml()}<button class="btn primary block" data-action="export-backup">${svg('download','tiny-icon')} Back up everything (with photos)</button><button class="btn block" data-action="export-csv">${svg('chart','tiny-icon')} Export spreadsheets (CSV)</button><button class="btn block" data-action="import-workouts">${svg('upload','tiny-icon')} Import from Hevy or Strong (CSV)</button><input type="file" id="import-workouts-file" accept=".csv,text/csv,text/comma-separated-values" hidden/><button class="btn block" data-action="import-backup">${svg('refresh','tiny-icon')} Restore from a backup file</button><input type="file" id="import-file" accept=".json,application/json" hidden/><div class="local-reset-control"><b>Delete data from this device</b><p class="small muted">Delete completed workouts, food logs, measurements, photos, custom plans and other personal settings saved here. Built-in workout plans will still appear. Cloud backups are separate.</p><button class="btn danger block" type="button" data-action="reset-all-local-data" data-hold="3000">${svg('trash','tiny-icon')} Hold 3 s to delete all local data</button></div><p class="hint">Keep the exported file private. It contains sensitive fitness details and photographs if you've added them.</p></div>
<details class="settings-advanced" id="settings-cloud-details" ${settingsCloudOpen?'open':''}>
 <summary class="settings-advanced-summary">
 <span class="settings-advanced-summary-icon" aria-hidden="true">${svg('cloud','tiny-icon')}</span>
 <span class="settings-advanced-summary-text"><strong>Advanced cloud backup</strong><small>Optional Supabase sync and recovery</small></span>
 ${svg('chevron','tiny-icon')}
 </summary><div class="settings-advanced-body">

<div class="card settings-cloud-card"><div class="row space"><span class="strong">${ses?`Signed in as ${escapeHtml(ses.user?.email||'Google user')}`:'Not signed in'}</span><span class="pill">${state.lastSync?'Last saved '+dateDisplay(state.lastSync.slice(0,10)):'Device-first'}</span></div><p class="small muted">${ses?'You can back up your data and restore it on another device. Automatic uploads can be enabled after your first manual backup.':'To enable private cloud sync, create your own Supabase project and configure Google OAuth using the provided SQL and setup guide.'}</p>${cfg?`<p class="hint">Project: ${escapeHtml(new URL(cfg.url).host)}</p>`:''}<div class="row" style="flex-wrap:wrap"><button class="btn" data-action="configure-cloud">${svg('settings','tiny-icon')} Configure</button>${ses?`<button class="btn" data-action="cloud-upload">Back up now</button><button class="btn" data-action="cloud-download">Restore</button><button class="btn ghost" data-action="cloud-logout">Sign out</button><button class="btn danger" data-action="delete-cloud-backup" data-hold="2000">Hold to delete cloud backup</button>`:`<button class="btn primary" data-action="google-login">Continue with Google</button>`}</div>${ses?`<label class="check-task"><input type="checkbox" class="checkbox" id="auto-cloud-sync" ${localStorage.getItem('recomp-auto-sync')==='yes'?'checked':''}/> Automatically back up changes after initial sync</label>`:''}</div>
</div></details></section>`
 };
 const page=SETTINGS_PAGES.find(x=>x.id===settingsPage);
 if(page&&pages[page.id])return `<div class="settings-subpage"><button type="button" class="btn history-back settings-back" data-action="settings-menu">${svg('chevron','tiny-icon')} Settings</button>${heading(escapeHtml(page.title),escapeHtml(page.desc))}${pages[page.id]}</div>`;
 return `${heading('Settings','Your goals, reminders and preferences.')}
 <nav class="settings-menu" aria-label="Settings">${SETTINGS_PAGES.map(x=>`<button type="button" class="settings-menu-row" data-action="settings-page" data-page="${x.id}"><span class="settings-menu-icon" aria-hidden="true">${svg(x.icon)}</span><span class="settings-menu-copy"><b>${escapeHtml(x.title)}</b><small>${escapeHtml(settingsSummary(x.id,{clerkUser,ses}))}</small></span>${svg('chevron','tiny-icon settings-menu-go')}</button>`).join('')}</nav>
 <p class="settings-menu-foot">Recomp keeps your records on this phone unless you turn on backup.</p>`;
}
const REST_CIRC=2*Math.PI*88;
function restFraction(){const r=state.session?.rest;if(!r)return 0;const total=Math.max(1,n(r.totalSeconds??state.session.exercises?.[r.exerciseIndex]?.restSeconds,60))*1000;const remaining=r.paused?r.remainingMs:Math.max(0,r.endsAt-Date.now());return Math.min(1,Math.max(0,remaining/total));}
function restOverlay(){if(!restSheet||!state.session?.rest)return '';const r=state.session.rest;return `<div class="sheet-backdrop" data-action="close-rest"></div><section class="timer-sheet" role="dialog" aria-label="Rest timer"><div class="sheet-handle"></div><div class="row space"><h2 class="section-title">Catch your breath</h2><button class="btn ghost" data-action="close-rest">${svg('x')}</button></div><div class="timer-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="ring-track" cx="100" cy="100" r="88"/><circle class="ring-bar" id="rest-ring-bar" cx="100" cy="100" r="88" stroke-dasharray="${REST_CIRC.toFixed(1)}" stroke-dashoffset="${(REST_CIRC*(1-restFraction())).toFixed(1)}"/></svg><div class="timer-number" id="main-timer">${clock(restLeft())}</div></div><p class="muted small" style="text-align:center;margin-top:-8px">${r.paused?'Timer paused':'Breathe. The weights are not going anywhere.'}</p><div class="timer-actions"><button class="btn" data-action="timer-minus">−15 sec</button><button class="btn" data-action="timer-pause">${svg(r.paused?'play':'pause','tiny-icon')} ${r.paused?'Resume':'Pause'}</button><button class="btn" data-action="timer-plus">+15 sec</button></div><button class="btn block" style="margin-top:15px" data-action="timer-skip">Skip rest</button><p class="hint" style="text-align:center">Countdown is saved if you minimise or reopen the app.</p></section>`;}
function modalField(key,label,value='',type='text',other=''){return `<div class="field"><label for="modal-${key}" class="label">${label}</label><input class="input" id="modal-${key}" name="${key}" type="${type}" ${other} value="${escapeHtml(value)}"/></div>`;}
// A completed press-and-hold already confirmed the action, so skip the pop-up.
function sureInApp(el,message,options){return wasHeld(el)?Promise.resolve(true):confirmInApp(message,options);}
function confirmInApp(message,{title='Please confirm',approveLabel='Confirm',cancelLabel='Cancel',danger=true}={}){
 return new Promise(resolve=>{
  if(confirmation){resolve(false);return;}
  confirmation={message,title,approveLabel,cancelLabel,danger,resolve};
  render();
  document.querySelector('[data-action="confirm-cancel"]')?.focus();
 });
}
function settleConfirmation(approved){
 const pending=confirmation;
 if(!pending)return;
 confirmation=null;
 render();
 pending.resolve(Boolean(approved));
}
function modalShell(title,content,formName='',button='Save'){return `<div class="modal-shade" data-action="close-modal"><div class="modal" role="dialog" aria-label="${escapeHtml(title)}"><div class="modal-title"><h2 class="section-title">${title}</h2><button class="btn round" data-action="close-modal" aria-label="Close">${svg('x')}</button></div>${formName?`<form id="${formName}">${content}<button class="btn primary block" type="submit">${button}</button></form>`:content}</div></div>`;}
function templateById(id){return state.templates.find(t=>t.id===id);}
function customGroupControls(t){
 const groups=listCustomGiantSets(t);
 const ungrouped=t.items.filter(item=>!item[12]).length;
 const enabled=ungrouped>=2&&nextAvailableGroup(t);
 return `<section class="custom-group-tools" aria-label="Your giant sets">
  <div class="row space"><div><b>Giant sets</b><p class="hint">Group two or more exercises, choose rounds and rest, and track them together.</p></div></div>
  ${groups.map(g=>`<div class="template-editor-row"><div class="editor-exercise-num">${escapeHtml(g.id)}</div><div class="template-editor-info"><b>Giant set ${escapeHtml(g.id)}</b><span class="small muted">${g.items.length} exercises · ${g.items[0]?.[2]} rounds · ${g.restSeconds} seconds rest</span></div><button class="btn ghost" data-action="edit-custom-giant-set" data-id="${escapeHtml(t.id)}" data-group="${escapeHtml(g.id)}" aria-label="Edit giant set ${escapeHtml(g.id)}">${svg('edit','tiny-icon')}</button><button class="btn ghost danger" data-action="remove-custom-giant-set" data-id="${escapeHtml(t.id)}" data-group="${escapeHtml(g.id)}" aria-label="Remove giant set ${escapeHtml(g.id)}">${svg('trash','tiny-icon')}</button></div>`).join('')}
  <button type="button" class="btn block" data-action="add-custom-giant-set" data-id="${escapeHtml(t.id)}" ${enabled?'':'disabled'}>${svg('plus','tiny-icon')} Create giant set</button>
  ${enabled?'':'<p class="hint">Add at least two exercises not already assigned to another group.</p>'}
  <p class="hint">Exercises run in their saved plan order. Group changes affect future sessions only.</p>
 </section>`;
}
function templateEditorView(t){
 const entries=t.items.map((entry,i)=>`<div class="template-editor-row"><div class="editor-exercise-num">${i+1}</div><div class="template-editor-info"><b>${escapeHtml(entry[1])}</b><span class="muted small">${escapeHtml(entry[9]||`${entry[2]} sets · ${entry[3]} reps`)} · ${entry[5]} sec rest${entry[12]?' · Group '+escapeHtml(entry[12]):''}</span></div><button type="button" class="btn ghost" data-action="edit-template-exercise" data-id="${escapeHtml(t.id)}" data-index="${i}" aria-label="Edit ${escapeHtml(entry[1])}">${svg('edit','tiny-icon')}</button><button type="button" class="btn ghost" data-action="preview-template-exercise" data-id="${escapeHtml(t.id)}" data-index="${i}" aria-label="Watch demonstration for ${escapeHtml(entry[1])}" title="Exercise video">${svg('play','tiny-icon')}</button><button type="button" class="btn ghost danger" data-action="delete-template-exercise" data-id="${escapeHtml(t.id)}" data-index="${i}" data-hold="1200" aria-label="Hold to remove ${escapeHtml(entry[1])}" title="Hold to remove">${svg('trash','tiny-icon')}</button></div>`).join('');
 return `<p class="small muted" style="margin:0 0 15px">Changes to plans apply to future workouts. Your active session and history won't change.</p>${t.notes?`<p class="hint" style="white-space:pre-line">Coach notes: ${escapeHtml(t.notes)}</p>`:''}
 <div class="template-edit-tools"><button type="button" class="btn" data-action="rename-template" data-id="${escapeHtml(t.id)}">${svg('edit','tiny-icon')} Rename</button><button type="button" class="btn" data-action="browse-template-videos" data-id="${escapeHtml(t.id)}" ${!t.items.length?'disabled':''}>${svg('play','tiny-icon')} Exercise videos</button><button type="button" class="btn danger" data-action="delete-template" data-id="${escapeHtml(t.id)}" data-hold="1500">${svg('trash','tiny-icon')} Hold to delete plan</button></div>
 <div class="template-editor-list">${entries||'<p class="muted small">No exercises yet. Add one below.</p>'}</div><button class="btn primary block" data-action="add-template-exercise" data-id="${escapeHtml(t.id)}">${svg('plus','tiny-icon')} Add exercise</button>${customGroupControls(t)}`;
}
function pendingPlanSwitch(targetId){
 const session=state.session,desired=templateById(targetId);
 if(!session||!desired)return;
 if(session.templateId===targetId){resumeWorkout();return;}
 state.session.minimized=false;
 tab='workouts';state.lastTab='workouts';exerciseOpen=session.activeIndex||0;
 restSheet=false;
 modal={type:'switch-workout',targetId};
 haptic('warning');
 motionChange(()=>render(),'expand');
 persist().catch(console.error);
}
function resumeWorkout(){
 if(!state.session)return;
 motionChange(()=>{
  state.session.minimized=false;tab='workouts';state.lastTab='workouts';exerciseOpen=state.session.activeIndex||0;render();
 },'expand');
 haptic('tap');persist().catch(console.error);
 window.scrollTo({top:0,behavior:'instant'});
}
async function switchWorkoutTo(targetId,shouldSave){
 const prior=state.session,desired=templateById(targetId);
 if(!prior||!desired)return;
 if(shouldSave){
  const done=prior.exercises.flatMap(e=>e.sets.filter(x=>x.done));
  if(!done.length){notify('Complete at least one set to save. Use Discard instead.');return;}
  state.workoutHistory.push({id:uid(),templateId:prior.templateId,date:today(),name:prior.name,startedAt:prior.startedAt,endedAt:Date.now(),durationMin:Math.max(1,Math.round((Date.now()-prior.startedAt)/60000)),sets:done.length,volume:done.reduce((v,x)=>v+n(x.kg)*n(x.reps),0),exercises:prior.exercises});rememberWorkoutSets(prior);
 }
 const next={id:uid(),name:desired.name,templateId:desired.id,startedAt:Date.now(),minimized:false,instructions:desired.notes||'',groupSettings:structuredClone(desired.groupSettings||{}),exercises:buildWorkoutExercises(desired),activeIndex:0,rest:null,warmupStatus:'pending'};
 motionChange(()=>{state.session=next;modal=null;restSheet=false;restAlertedFor=null;tab='workouts';state.lastTab='workouts';exerciseOpen=0;render();},'expand');
 haptic('success');await persist();window.scrollTo({top:0,behavior:'instant'});
}
// Search never makes a network request. Estimates are calculated from locally authored recipes.
function foodSearchResults(query=''){
 const list=searchFoods(query,24);
 const total=query.trim()?list.length:FOOD_COUNT;
 return `<div class="food-search-count">${query.trim()?`${list.length} ${list.length===1?'match':'matches'}`:`${total.toLocaleString('en-GB')} foods · everyday basics first`}</div>${list.length?list.map(item=>`<button type="button" class="food-result" data-action="food-pick" data-id="${escapeHtml(item.id)}"><span class="food-result-symbol">${svg('food')}</span><span class="food-result-info"><strong>${escapeHtml(item.name)}</strong><small>${item.portion?`${escapeHtml(item.category)} · ${escapeHtml(item.portion)} · ${num(Math.round(item.per100.calories*item.defaultGrams/100))} kcal`:`${escapeHtml(item.category)} · estimated per 100 g`}</small></span><span class="food-result-cal">${num(item.per100.calories)}<small>kcal</small></span>${svg('chevron','tiny-icon')}</button>`).join(''):`<div class="food-search-empty"><b>No matching sample food yet</b><p>Try another spelling (such as bhindi, okra or chapati), or add your own dish manually.</p></div>`}`;
}
function foodSearchView(){
 const q=modal.query||'';
 return modalShell('Search foods',`<p class="food-search-intro">Everyday basics and Indian home cooking, all offline. Choose a food, check the <b>weight</b>, then review before saving.</p><label class="label" for="food-search-input">Find a food</label><div class="food-search-control">${svg('search')}<input class="input" id="food-search-input" type="search" placeholder="Try boiled egg, avocado, dal, roti…" value="${escapeHtml(q)}" autocomplete="off" spellcheck="false" maxlength="80"/></div><div id="food-search-results" class="food-search-results" aria-live="polite">${foodSearchResults(q)}</div><div class="food-search-footer"><p class="hint">Recipe-based estimates, not laboratory-tested values. Cooking oil and portions vary by home.</p><button type="button" class="btn block" data-action="manual-food">${svg('plus','tiny-icon')} Enter my own food</button></div>`);
}
function foodPortionView(){
 const food=findFood(modal.foodId);
 if(!food)return foodSearchView();
 const grams=Number.isFinite(Number(modal.grams))?Number(modal.grams):food.defaultGrams;
 const vals=nutrientsForGrams(food,grams||food.defaultGrams);
 const meal=modal.meal||'Breakfast';
 return modalShell('Log a food',`<form id="form-catalogue-food"><button type="button" class="food-back" data-action="food-back">${svg('chevron','tiny-icon')} Back to search</button><div class="food-picked"><span class="eyebrow">RECOMP INDIAN FOODS</span><h3>${escapeHtml(food.name)}</h3><p class="hint">Home-recipe estimate · ${escapeHtml(food.category)}</p></div><div class="field"><label class="label" for="food-grams">Cooked portion (grams)</label><div class="food-grams-row"><input class="input" id="food-grams" name="grams" type="number" inputmode="decimal" step="1" min="1" max="5000" required value="${grams}"/><span>g</span></div></div><div class="field"><label class="label" for="food-meal">Add to</label><select id="food-meal" name="meal" class="input">${['Breakfast','Lunch','Dinner','Snack'].map(name=>`<option value="${name}" ${name===meal?'selected':''}>${name}</option>`).join('')}</select></div><div class="field"><label class="label" for="food-date">Date</label><input class="input" id="food-date" name="date" type="date" value="${today()}" required/></div><div class="food-preview-macros" id="food-preview-macros">${foodNutritionPreview(vals)}</div><p class="hint">Estimates use representative ingredients. Some dishes include oil or ghee. Actual portions and cooking methods vary; you can use manual entry instead.</p><button class="btn primary block" type="submit">Add to food diary</button></form>`);
}
function foodNutritionPreview(values){return `<div class="food-calorie-head"><span>Estimated energy</span><b>${num(values.calories)} <small>kcal</small></b></div><div class="food-macro-grid">${[['protein','Protein'],['carbs','Carbs'],['fat','Fat'],['fibre','Fibre']].map(([key,label])=>`<div><b>${n(values[key]).toFixed(1)} g</b><span>${label}</span></div>`).join('')}</div>`;}
function launchNutrition(mode='home', meal=null){
 toggleFoodMenu(false);
 openNutrition({mode,meal:meal||mealForHour(),lookupProduct:lookupBarcode,
  save:async entries=>{
   // Save chosen dates, never replace existing diary rows.
   state.food.push(...entries.map(item=>({...item,id:uid(),foodSource:item.source==='Open Food Facts'?'openfoodfacts':'recomp-estimate-v1'})));
   if(entries[0]?.meal)foodMeal=entries[0].meal;
   await commit();notify(entries.length===1?'Logged. Future you says thanks.':`${entries.length} foods logged. Thorough.`);
  },
  manual:selected=>{modal={type:'food',meal:selected||mealForHour()};render();},notify,
  shortcuts:{
   suggest:meal=>suggestFoods({diary:state.food,meal,today:today(),findFood,proteinLeft:n(state.goals?.protein)-nutritionTotals().protein}),
   recent:()=>recentFoods(state.food,{limit:10}),
   yesterday:(meal,date)=>sameAsYesterday(state.food,meal,date),
   savedMeals:()=>state.savedMeals||[],
   copy:copyEntry
  }
 });
}
function toggleFoodMenu(open){
 foodMenuOpen=Boolean(open);const cluster=document.getElementById('food-fab-cluster');
 const button=document.getElementById('food-fab-button');if(!cluster||!button)return;
 cluster.classList.toggle('is-open',foodMenuOpen);
 button.setAttribute('aria-expanded',String(foodMenuOpen));
 const menu=document.getElementById('food-fab-menu');if(menu)menu.setAttribute('aria-hidden',String(!foodMenuOpen));
 for(const action of cluster.querySelectorAll('.food-fab-option'))action.tabIndex=foodMenuOpen?0:-1;
}
function stopWorkoutView(){
 const s=state.session;if(!s)return '';
 const total=s.exercises.reduce((a,e)=>a+e.sets.length,0),done=s.exercises.reduce((a,e)=>a+e.sets.filter(x=>x.done).length,0);
 return modalShell('Stop this workout?',`<p class="stop-workout-summary"><b>${escapeHtml(workoutNameParts(s.name)[0])}</b><span>${done} of ${total} sets done · <span class="elapsed">${elapsed(s.startedAt)}</span></span></p>
 <div class="stop-workout-actions">
  <button type="button" class="btn primary block" data-action="stop-save" ${done?'':'disabled aria-describedby="stop-save-hint"'}>${svg('check','tiny-icon')} Save workout</button>
  ${done?'':'<p class="hint" id="stop-save-hint">Complete at least one set to save this workout.</p>'}
  <button type="button" class="btn danger block hold-btn" data-action="stop-discard" data-hold="1500">${svg('trash','tiny-icon')} Hold to discard</button>
  <button type="button" class="btn ghost block" data-action="close-modal">Cancel</button>
 </div>
 <p class="hint">Press and hold Discard to remove this session. Your saved workouts and plans stay as they are.</p>`);
}
function modalView(){if(!modal)return '';
if(modal.type==='stop-workout')return stopWorkoutView();
if(modal.type==='reminder-prompt')return reminderPromptView();
if(modal.type==='help-intro')return `<div class="modal-shade help-shade"><div class="modal help-modal" role="dialog" aria-modal="true" aria-label="How Recomp will help you">${helpIntroHtml(state,{native:isNativeApp(),watch:Boolean(nativeStatus?.watch?.connected)})}</div></div>`;
if(modal.type==='meal-guide')return modalShell('Plate guide',`<div class="meal-guide-modal">${mealGuideView()}</div>`);
if(modal.type==='fitness-profile')return modalShell('Your personal fitness journey','<p class="hint">Your interview has a new six-stage experience. Close this window and choose Edit fitness profile to begin.</p>');
if(modal.type==='personal-prompt'){
 if(!state.fitnessProfile)return modalShell('Complete profile first','<p class="hint">Save a fitness profile to generate your personal GPT prompt.</p><button type="button" class="btn primary block" data-action="fitness-profile">Complete profile</button>');
 const prompt=buildPersonalPlanningPrompt(state.fitnessProfile,{measurements:state.measurements?.at(-1)||null});
 return modalShell('Your personalised GPT prompt',`<p class="hint personal-plan-hint">Copy this text into your own GPT chat. It includes any measurements and preferences you entered, so review it before sharing with another service. Recomp does not send anything automatically.</p>
 <textarea id="personal-prompt-text" class="input personal-prompt" readonly aria-label="GPT planning prompt">${escapeHtml(prompt)}</textarea>
 <button type="button" class="btn primary block" data-action="personal-prompt-copy">Copy prompt</button>
 <p class="hint">Ask your GPT to generate JSON. Save its reply as a UTF-8 file named <b>recomp-plan.json</b> and upload it to Recomp. PDFs and Excel files are not supported by this importer yet.</p>
 <button type="button" class="btn block" data-action="personal-plan-upload">Import generated JSON</button>`);
}
if(modal.type==='personal-plan-import')return modalShell('Import your personal plan',
 `<p class="hint">Select Recomp JSON generated by your own GPT. It is read on this device, never sent to Cloudflare. Review workouts and nutrition before applying.</p>
 <label class="label" for="personal-plan-file">Select plan JSON file</label>
 <input type="file" class="input" id="personal-plan-file" accept=".json,application/json"/>
 ${personalImportReview?personalPlanPreviewHtml(personalImportReview)+'<button class="btn primary block" type="button" data-action="personal-plan-apply">Apply reviewed plan</button>':'<p class="hint">Only versioned Recomp JSON is supported. Excel/CSV/PDF conversion can be added later.</p>'}`);

if(modal.type==='switch-workout'){
 const current=state.session,next=templateById(modal.targetId),done=current?.exercises.flatMap(e=>e.sets.filter(x=>x.done)).length||0;
 if(!current||!next)return '';
 return modalShell('Another workout is running',`<div class="switch-workout-notice"><span class="status-dot"></span><b>${escapeHtml(current.name)}</b><span class="muted small">${done} sets completed</span></div><p>You're still in <b>${escapeHtml(current.name)}</b>. Would you like to end it and start <b>${escapeHtml(next.name)}</b>?</p><div class="stack"><button class="btn primary block" data-action="keep-workout">Continue ${escapeHtml(current.name)}</button><button class="btn block" data-action="switch-save" data-id="${escapeHtml(next.id)}" ${done===0?'disabled':''}>${svg('check','tiny-icon')} Finish ${escapeHtml(current.name)} and start ${escapeHtml(next.name)}</button><button class="btn danger block" data-action="switch-discard" data-id="${escapeHtml(next.id)}">Discard ${escapeHtml(current.name)} and start ${escapeHtml(next.name)}</button></div><p class="hint">Finish saves completed sets to your workout history. Discard permanently removes this unfinished session.</p>`);
}
if(modal.type==='session-exercise')return modalShell('Add exercise to this session',`${modalField('name','Exercise name','','text','required maxlength="90" placeholder="e.g. Face Pull"')}<div class="field-row">${modalField('sets','Sets',3,'number','min="1" max="12" required')}${modalField('reps','Target reps',10,'number','min="1" max="100" required')}${modalField('kg','Starting weight (kg)',0,'number','min="0" max="2000" step="0.5" required')}${modalField('rest','Rest between sets (seconds)',90,'number','min="0" max="1800" step="15" required')}</div><label class="check-task"><input type="checkbox" name="saveToTemplate" class="checkbox"/> Also add this to my saved workout plan for next time</label><p class="hint">This exercise will appear immediately in your current session. Other completed sets stay saved.</p>`,'form-session-exercise','Add to current workout');
if(modal.type==='new-template')return modalShell('Create workout plan',`${modalField('name','Workout name','','text','required maxlength="70" placeholder="e.g. Upper Body C"')}<p class="hint">Once created, add your own exercises and start whenever you're ready.</p>`,'form-new-template','Create plan');
if(modal.type==='edit-template'){const t=templateById(modal.id);return t?modalShell(`Edit ${escapeHtml(t.name)}`,templateEditorView(t)):'';}
if(modal.type==='video-library'){
 const t=templateById(modal.id);if(!t)return '';
 const entries=t.items.map((e,i)=>`<div class="template-editor-row"><div class="editor-exercise-num">${i+1}</div><div class="template-editor-info"><b>${escapeHtml(e[1])}</b><span class="muted small">${escapeHtml(e[9]||'Technique demo')}</span></div><button type="button" class="btn" data-action="preview-template-exercise" data-id="${escapeHtml(t.id)}" data-index="${i}">${svg('play','tiny-icon')} Watch</button></div>`).join('');
 return modalShell('Exercise videos · '+escapeHtml(t.name),`<p class="hint">Open any exercise for a checked demonstration or a YouTube search for its precise variation. Videos load only when you press Play.</p><div class="template-editor-list">${entries||'<p class="hint">No exercises in this plan yet.</p>'}</div>`);
}
if(modal.type==='rename-template'){const t=templateById(modal.id);return t?modalShell('Rename workout plan',`${modalField('name','Workout name',t.name,'text','required maxlength="70"')}`,'form-rename-template','Rename plan'):'';}
if(modal.type==='custom-giant-set'){
 const t=templateById(modal.id);if(!t)return '';
 const old=modal.groupId?listCustomGiantSets(t).find(g=>g.id===modal.groupId):null;
 if(modal.groupId&&!old)return '';
 const candidates=t.items.map((item,i)=>({item,index:i})).filter(({item})=>!item[12]||item[12]===modal.groupId);
 const memberRows=candidates.map(({item,index})=>`<label class="check-task"><input type="checkbox" class="checkbox" name="member" value="${index}" ${item[12]===modal.groupId?'checked':''}/> <span>${escapeHtml(item[1])} <span class="muted small">· ${item[2]} sets</span></span></label>`).join('');
 const rounds=old?Math.max(...old.items.map(item=>item[2])):Math.min(12,candidates[0]?.item?.[2]||3);
 const rest=old?.restSeconds??60;
 return modalShell(old?'Edit giant set '+escapeHtml(old.id):'Create a giant set',`
  <p class="hint">Choose 2–12 exercises. They'll run in the order they appear in your saved workout plan, without stopping between movements.</p>
  <fieldset class="custom-group-members"><legend class="label">Exercises in this giant set</legend>${memberRows||'<p class="hint">Add some ungrouped exercises first.</p>'}</fieldset>
  <div class="field-row">${modalField('rounds','Rounds',rounds,'number','required min="1" max="12" step="1"')}${modalField('restSeconds','Rest between rounds (seconds)',rest,'number','required min="0" max="900" step="15"')}</div>
  <div class="field"><label class="label" for="modal-groupNotes">Instructions (optional)</label><textarea class="input" id="modal-groupNotes" name="groupNotes" rows="3" maxlength="350" placeholder="e.g. A1 to A3 back-to-back, then rest">${escapeHtml(old?.notes||'')}</textarea></div>
  <p class="hint">Changing rounds updates the selected exercises' future targets. Existing sessions, logged history and starting weights remain saved.</p>
  `,'form-custom-giant-set',old?'Save giant set':'Create giant set');
}
if(modal.type==='template-exercise'){
 const t=templateById(modal.id),old=modal.index==null?null:t?.items[modal.index];if(!t)return '';
 return modalShell(old?'Edit exercise':'Add custom exercise',`${modalField('name','Exercise name',old?.[1]||'','text','required maxlength="90" placeholder="e.g. Cable Face Pull"')}<div class="field-row">${modalField('sets','Sets',old?.[2]??3,'number','min="1" max="12" required')}${modalField('reps','Target reps',old?.[3]??10,'number','min="1" max="100" required')}${modalField('kg','Starting weight (kg)',old?.[4]??0,'number','min="0" max="2000" step="0.5" required')}${modalField('rest','Rest (seconds)',old?.[5]??90,'number','min="0" max="1800" step="15" required')}</div>${modalField('alternatives','Alternative exercises (optional, comma separated)',old?.[6]?.join(', ')||'','text','maxlength="500"')}${modalField('target','Target shown in plan (optional)',old?.[9]||'','text','maxlength="100"')}<div class="field"><label class="label" for="modal-coach-notes">Exercise notes / FTS instructions</label><textarea class="input" id="modal-coach-notes" name="coachNotes" rows="4" maxlength="1200">${escapeHtml(old?.[8]||'')}</textarea></div><div class="field"><label class="label" for="modal-unit">Track repetitions or time</label><select class="input" id="modal-unit" name="unit">${[['reps','Reps'],['seconds','Seconds'],['minutes','Minutes']].map(([value,label])=>`<option value="${value}" ${value===(old?.[10]||'reps')?'selected':''}>${label}</option>`).join('')}</select></div><p class="hint">Set up the default for future sessions. Weights and reps can always be changed while training.</p>`,'form-template-exercise',old?'Save exercise':'Add exercise');
}
if(modal.type==='water')return modalShell('Log water',`${modalField('amount','Water amount (ml)',250,'number','min="1" max="15000" required')}${modalField('date','Date',today(),'date','required')}<p class="hint">Use any amount. Set your preferred quick-add size with the water controls on the dashboard.</p>`,'form-water','Add water');
if(modal.type==='water-config')return modalShell('Water controls',`${modalField('waterDefault','Amount added by + or a Water card tap (ml)',state.waterDefault||250,'number','min="1" max="5000" required')}${modalField('waterGoal','Daily water goal (ml)',state.goals.water,'number','min="1" max="15000" required')}<p class="hint">The − and + buttons subtract or add this amount. Set your usual glass size here.</p>`,'form-water-config','Save water settings');
if(modal.type==='edit-task'){const t=todaysTasks().find(t=>t.id===modal.id);return t?modalShell('Edit daily task',`${modalField('name','Task description',t.label,'text','maxlength="100" required')}`,'form-edit-task','Save task'):'';}
if(modal.type==='meal-guide-item'){
 const item=mealGuideItems().find(x=>x.id===modal.id);
 const group=item?.group||'Breakfast',label=item?.label||'',description=item?.description||'';
 return modalShell(item?'Edit guide entry':'Add guide entry',`<div class="field"><label class="label" for="guide-group">Meal</label><select class="input" id="guide-group" name="group">${['Breakfast','Lunch & Dinner'].map(g=>`<option value="${g}" ${g===group?'selected':''}>${g}</option>`).join('')}</select></div>${modalField('label','Title',label,'text','required maxlength="50" placeholder="e.g. Protein foods"')}<div class="field"><label class="label" for="guide-description">Portions / options</label><textarea class="input" id="guide-description" name="description" rows="3" maxlength="350" required placeholder="e.g. 2 rotis or 150 g cooked rice">${escapeHtml(description)}</textarea></div><p class="hint">Reference only. No food entries or calorie targets are changed.</p>`,'form-meal-guide-item',item?'Save changes':'Add to guide');
}
if(modal.type==='barcode')return barcodeView();
if(modal.type==='barcode-portion')return barcodePortionView();
if(modal.type==='food-photo')return photoMealView();
if(modal.type==='food-search')return foodSearchView();
if(modal.type==='food-portion')return foodPortionView();
if(modal.type==='food')return modalShell('Log a meal',`${modalField('name','Food or meal name','','text','required maxlength="100"')}<div class="field"><label class="label">Meal</label><select class="input" name="meal">${['Breakfast','Lunch','Dinner','Snack'].map(m=>`<option ${m===(modal.meal||'Breakfast')?'selected':''}>${m}</option>`).join('')}</select></div><div class="field"><label class="label">Values are</label><select class="input" name="basis"><option value="total">For what I ate</option><option value="100">Per 100 g / 100 ml</option><option value="1">Per gram</option></select></div><div class="field"><label class="label">Amount eaten (g / ml)</label><input class="input" name="grams" type="number" min="0" max="5000" step="any" placeholder="Only needed for per 100 g or per gram"></div><div class="field-row">${modalField('calories','Calories (kcal)',0,'number','min="0" step="any" required')}${modalField('protein','Protein (g)',0,'number','min="0" step="0.1"')}${modalField('carbs','Carbs (g)',0,'number','min="0" step="0.1"')}${modalField('fat','Fat (g)',0,'number','min="0" step="0.1"')}${modalField('fibre','Fibre (g)',0,'number','min="0" step="0.1"')}${modalField('date','Date',today(),'date','required')}</div><p class="hint">Enter values from the package or a reliable recipe estimate. For a mixed meal, add each food separately or use Photo meal.</p>`,'form-food','Add to diary');
if(modal.type==='weight')return modalShell('Add weekly weight',`${modalField('weight','Body weight (kg)',state.weights.at(-1)?.kg ?? '','number','step="0.1" min="20" max="400" required')}${modalField('date','Measurement date',today(),'date','required')}`,'form-weight','Save weigh-in');
if(modal.type==='measure-wizard')return measureWizard({i:modal.i,values:modal.values,unit:measureUnit(),date:modal.date,last:lastMeasures()});
if(modal.type==='measurement') {const old=state.measurements.at(-1)||{};return modalShell('Body measurements',`${modalField('date','Date',today(),'date','required')}<p class="hint">All body measurements below are in inches. Leave unknown values blank.</p><div class="field-row">${JOURNEY_MEASUREMENTS.map(([key,label])=>[key,label]).map(([k,l])=>modalField(k,l,old[k]??'','number','step="0.1" min="0"')).join('')}</div>`,'form-measurement','Save measurements');}
if(modal.type==='photo-guide')return photoGuideView();
if(modal.type==='photo')return modalShell('Add progress photo',`${modalField('date','Photo date',today(),'date','required')}<div class="field"><label class="label">View</label><select class="input" name="view"><option>Front</option><option>Left side</option><option>Right side</option><option>Back</option></select></div><div class="field"><label class="label">Choose photo</label><input class="input" type="file" name="photo" accept="image/*" required/></div><p class="hint">The photo is compressed locally and stored offline. It will only be uploaded if you connect and back up to your own cloud.</p>`,'form-photo','Save photo');
if(modal.type==='steps')return modalShell('Steps',stepsSheetHtml());
if(modal.type==='sleep-log'){const p=cleanPlan(state.sleepPlan);return modalShell('Log last night',`<form id="form-sleep" class="stack"><div class="field-row"><div class="field"><label class="label" for="sleep-bed">Went to bed</label><input class="input" id="sleep-bed" name="bed" type="time" value="${sleepClock(p.bed)}" required/></div><div class="field"><label class="label" for="sleep-wake">Woke up</label><input class="input" id="sleep-wake" name="wake" type="time" value="${sleepClock(p.wake)}" required/></div></div><p class="hint">Saved for this morning. A night from Health Connect for the same day replaces it.</p><button class="btn primary block" type="submit">Save night</button></form>`);}
if(modal.type==='activity'){let a=activityToday();return modalShell('Manual activity entry',`${modalField('steps','Steps today',a.steps,'number','min="0" required')}${modalField('activeCalories','Calories burnt during activity (kcal)',a.activeCalories,'number','min="0" required')}${modalField('date','Date',today(),'date','required')}<p class="hint">Samsung Health/Health Connect automatic import is planned for a native Android development phase.</p>`,'form-activity','Update activity');}
if(modal.type==='task')return modalShell('Add a daily task',`${modalField('name','Task description','','text','maxlength="100" required')}`,'form-task','Add task');
if(modal.type==='rest-setting'){let e=state.session.exercises[modal.index];return modalShell('Exercise rest time',`${modalField('seconds','Rest duration (seconds)',e.restSeconds,'number','min="0" max="1800" step="15" required')}`,'form-rest-setting','Save duration');}
if(modal.type==='swap'){let e=state.session.exercises[modal.index];return modalShell('Swap exercise',`<p class="muted small">Replacing <b>${escapeHtml(e.name)}</b>. Your completed sets and their values will stay in the session, but progression history is separate for each exercise.</p><div class="field"><label class="label">${escapeHtml(currentPlace()?.name||'Your kit')}: alternatives that fit</label><select class="input" name="exercise">${[...kitAlternatives(e.name,{alts:e.alts||[],kit:currentKit()}),e.name].map(x=>`<option>${escapeHtml(x)}</option>`).join('')}</select></div>${modalField('custom','Or enter another exercise name','')}`,'form-swap','Replace exercise');}
if(modal.type==='notes'){let e=state.session.exercises[modal.index];return modalShell('Exercise notes',`<div class="field"><label class="label">Form cues or reminders</label><textarea class="input" name="notes" rows="5" maxlength="500">${escapeHtml(e.notes||'')}</textarea></div>`,'form-notes','Save note');}
if(modal.type==='video'){
 const item=modal.templateId?templateById(modal.templateId)?.items?.[modal.index]:null;
 const exercise=modal.templateId?(item?{name:item[1],notes:item[8]||''}:null):state.session?.exercises?.[modal.index];
 return modalShell('Exercise demonstration',renderExerciseDemonstration(exercise,{playing:modal.playing}));
}
if(modal.type==='clerk')return modalShell('Set up Clerk sign-in',`${modalField('key','Clerk publishable key (pk_test_ or pk_live_)','','text','required autocomplete="off" spellcheck="false"')}<p class="hint">Paste only the public publishable key from your Clerk Dashboard. This enables your own phone to test the sign-in flow. For all users, set the key in clerk-auth.js before releasing. Do not use a secret key here.</p>`,'form-clerk','Save publishable key');
if(modal.type==='cloud'){const cfg=cloud.getConfig();return modalShell('Configure private cloud',`${modalField('url','Supabase project URL',cfg?.url||'','url','placeholder="https://your-project.supabase.co" required')}${modalField('key','Supabase public publishable/anon key',cfg?.key||'','text','required')}<p class="hint">Use only a Supabase public publishable/anon key, never a service-role or secret key. Google OAuth must first be enabled in your Google Cloud and Supabase projects. Sign-in is optional and does not erase local records.</p>`,'form-cloud','Save cloud configuration');}
if(modal.type==='workout-summary')return modalShell('Session banked',`<div id="recomp-workout-win" class="recomp-workout-win" aria-hidden="true"><span class="recomp-win-mark"><svg viewBox="0 0 60 60"><path class="recomp-win-tick" d="M11 30L24 43L49 17"/></svg></span>${Array.from({length:14},(_,i)=>{const angle=i*2*Math.PI/14,dist=68+(i%3)*16;return '<i class="recomp-win-spark" data-dx="'+Math.round(Math.cos(angle)*dist)+'" data-dy="'+Math.round(Math.sin(angle)*dist)+'" data-rot="'+i*70+'"></i>';}).join('')}</div><div class="banked-card" data-foil><span class="reward-kicker">This session</span><div class="banked-stats"><div><b>${modal.duration}</b><span>min</span></div><div><b>${modal.sets}</b><span>sets</span></div><div><b>${num(modal.volume)}</b><span>kg moved</span></div></div></div>${lastTimeCompare(modal)}${personalBestBadge(modal.pbs||[])}<p class="small muted" style="text-align:center">Legend behaviour. Eat, hydrate, sleep. Repeat.</p>${modal.auto?'<p class="small muted workout-auto-note">Last set done, so your workout was saved automatically. Not finished? Tap Undo to carry on.</p>':''}<div class="history-summary-actions"><button class="btn block" data-action="undo-finish-workout" data-id="${escapeHtml(modal.historyId||'')}" ${modal.historyId?'':'disabled'}>↶ Undo finish · Reopen workout</button><button class="btn primary block" data-action="view-workout-history">View workout history</button><button class="btn block" data-action="close-modal">Back to workout plans</button></div>`);
return '';
}
function navHtml(){return `<nav class="nav" aria-label="Main navigation">${[['home','home','Dashboard'],['workouts','dumbbell','Workouts'],['nutrition','food','Nutrition'],['body','chart','Body tracker'],['you','user','You']].map(([id,iconName,label])=>`<button class="nav-btn ${tab===id?'active':''}" data-action="tab" data-tab="${id}">${svg(iconName)} ${label}</button>`).join('')}<button class="nav-btn ${tab==='settings'?'active':''}" data-action="tab" data-tab="settings">${svg('settings')} Settings</button></nav>`;}
function syncDock(visible){
 let dock=document.getElementById('recomp-bottom-dock');
 const pages=[['home','home','Home'],['workouts','dumbbell','Workouts'],['nutrition','food','Nutrition'],['body','chart','Body'],['you','user','You']];
 if(!dock){
  dock=document.createElement('nav');dock.id='recomp-bottom-dock';dock.className='bottom-nav premium-dock foil-tint';dock.setAttribute('aria-label','Main navigation');
  dock.innerHTML='<span class="dock-selection" aria-hidden="true"></span>'+pages.map(([id,ico,label])=>`<button class="bottom-btn" data-action="tab" data-tab="${id}" type="button" aria-label="${label}" title="${label}">${svg(ico)}<span>${label}</span></button>`).join('');
  dock.style.setProperty('--active-tab-index',String(Math.max(0,pages.findIndex(([id])=>id===tab))));
  document.body.appendChild(dock);
 }
 dock.hidden=!visible;
 dock.style.display=visible?'':'none';
 dock.setAttribute('aria-hidden',visible?'false':'true');
 for(const button of dock.querySelectorAll('.bottom-btn')){
  const isActive=button.dataset.tab===tab;
  button.classList.toggle('active',isActive);
  if(isActive)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 }
 if(visible){
   const selected=dock.querySelector('.bottom-btn.active');
   const selection=dock.querySelector('.dock-selection');
   if(selected&&selection){
    // Use real button geometry, not percentage transforms that drift at the edges.
    selection.style.width=`${selected.offsetWidth}px`;
    selection.style.transform=`translate3d(${selected.offsetLeft}px,0,0)`;
   }
  }
}
// Move elapsed time and set count into the sticky header as the title scrolls away.
let workoutScrollFrame=0;
// On Workouts, the floating bar steps aside while the in-progress card is on
// screen, and slides in once you scroll past it, so it's always one tap away.
let sessionNoticeObserver=null;
function watchSessionNotice(){
 sessionNoticeObserver?.disconnect();sessionNoticeObserver=null;
 const bar=document.querySelector('.floating-workout.on-workouts');
 const notice=document.querySelector('.active-session-notice');
 if(!bar)return;
 if(!notice||typeof IntersectionObserver!=='function'){bar.classList.remove('near-notice');return;}
 sessionNoticeObserver=new IntersectionObserver(([entry])=>{bar.classList.toggle('near-notice',entry.isIntersecting);},{threshold:0.15});
 sessionNoticeObserver.observe(notice);
}
// v3.30: how this session compares with the last time this plan was done.
function lastTimeCompare(m){
 const p=m?.prev;if(!p)return '<p class="banked-compare">First time on this plan. This is your baseline.</p>';
 const parts=[];
 const dv=Math.round(n(m.volume)-p.volume);
 if(p.volume>0||m.volume>0)parts.push(dv>0?`<b class="up">+${num(dv)} kg</b> moved`:dv<0?`<b>${num(dv)} kg</b> moved`:'same kg moved');
 const ds=n(m.sets)-p.sets;
 if(ds)parts.push(ds>0?`<b class="up">${ds} more</b> set${ds===1?'':'s'}`:`${Math.abs(ds)} fewer set${ds===-1?'':'s'}`);
 const dm=n(m.duration)-p.duration;
 if(Math.abs(dm)>=2)parts.push(dm<0?`<b class="up">${Math.abs(dm)} min</b> quicker`:`${dm} min longer`);
 return `<p class="banked-compare"><span>vs last time</span> ${parts.length?parts.join(' · '):'Right on par with last time'}</p>`;
}
// v3.30: a quick tick stamp so a completed set feels confirmed in Rounds view,
// where the card moves straight on to the next exercise.
function setDoneFlash(e){
 document.querySelector('.set-done-flash')?.remove();
 const el=document.createElement('div');el.className='set-done-flash';el.setAttribute('role','status');
 el.innerHTML=`<span class="set-done-mark"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><b>${escapeHtml(String(e?.name||'Set').slice(0,32))} done</b>`;
 document.body.append(el);setTimeout(()=>el.remove(),1100);
}
function playWorkoutMotion(){
 const s=state.session,bar=document.querySelector('.workout-progress .progress>div');
 const total=s.exercises.reduce((a,e)=>a+e.sets.length,0),done=s.exercises.reduce((a,e)=>a+e.sets.filter(x=>x.done).length,0);
 const pct=total?done/total*100:0;
 if(bar&&lastWorkoutPct!=null&&Math.abs(lastWorkoutPct-pct)>.1)runMotion('playProgressFill',bar,lastWorkoutPct,pct);
 lastWorkoutPct=pct;
 const m=workoutMotion;workoutMotion=null;
 if(!m)return;
 if(m.done)runMotion('playSetTick',document.querySelector(`[data-action="tick-set"][data-ex="${m.ex}"][data-set="${m.set}"]`));
 if(m.done&&s.giantView!=='detailed'&&getGiantGroups(s).length)setDoneFlash(s.exercises[m.ex]);
 const card=document.querySelector(`[data-ex-card="${s.activeIndex}"]`);
 if(m.done&&s.activeIndex!==m.ex&&card){
  runMotion('playExerciseAdvance',card,document.querySelector(`[data-ex-card="${m.ex}"]`));
  const top=card.getBoundingClientRect().top;
  if(top>window.innerHeight*.55||top<80)card.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'});
 }
}
function updateWorkoutScrollHeader(){
 const main=document.querySelector('.main.workout-focus-shell');
 const titleCounter=main?.querySelector('.workout-start-progress');
 const header=main?.querySelector('.workout-scroll-header');
 if(!main||!titleCounter||!header)return;
 const amount=Math.min(1,Math.max(0,(170-titleCounter.getBoundingClientRect().top)/100));
 main.style.setProperty('--focus-amount',String(amount));
 header.classList.toggle('is-scrolled',amount>.06);
 header.querySelector('.workout-header-progress')?.setAttribute('aria-hidden',String(amount<.5));
 titleCounter.setAttribute('aria-hidden',String(amount>=.5));
}
function scheduleWorkoutScrollHeader(){
 if(workoutScrollFrame)return;
 workoutScrollFrame=requestAnimationFrame(()=>{workoutScrollFrame=0;updateWorkoutScrollHeader();});
}
window.addEventListener('scroll',scheduleWorkoutScrollHeader,{passive:true});
window.addEventListener('resize',scheduleWorkoutScrollHeader,{passive:true});
// Reveal mobile navigation and floating actions when scrolling up.
// Active workout mode keeps its own persistent Minimise / Discard glass header.
let scrollChromeState={lastY:0,hidden:false,down:0},scrollChromeFrame=0;
function resetScrollChrome(){
 scrollChromeState={lastY:window.scrollY,hidden:false,down:0};
 document.body.classList.remove('scroll-chrome-hidden');
}
function updateScrollChrome(){
 if(!state)return; // A scroll can fire while saved data is still loading.
 const editing=document.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]');
 const focused=Boolean(state.session&&!state.session.minimized&&tab==='workouts');
 const locked=window.innerWidth>760||focused||Boolean(modal||confirmation)||Boolean(editing);
 const next=nextScrollChromeState(scrollChromeState,window.scrollY,{locked});
 if(next.hidden&&!scrollChromeState.hidden&&foodMenuOpen)toggleFoodMenu(false);
 scrollChromeState=next;
 document.body.classList.toggle('scroll-chrome-hidden',next.hidden);
}
function scheduleScrollChrome(){
 if(scrollChromeFrame)return;
 scrollChromeFrame=requestAnimationFrame(()=>{scrollChromeFrame=0;updateScrollChrome();});
}
window.addEventListener('scroll',scheduleScrollChrome,{passive:true});
window.addEventListener('resize',scheduleScrollChrome,{passive:true});
document.addEventListener('focusin',scheduleScrollChrome);
// Weekly check-in data, shared by Today (Sundays and Mondays) and the You page.
function userGoal(){return String(state.basicProfile?.goal||state.fitnessProfile?.goal||'');}
function checkinData(){const you=getYouData();return weeklyCheckin({today:today(),weights:state.weights,history:state.workoutHistory,food:state.food,goals:state.goals,device:you.device,target:Number(state.basicProgramme?.days||state.fitnessProfile?.days)||null,goal:userGoal()});}
function homeCheckinHtml(){if(!state.weeklyCheckinPreview&&!shouldShowCheckin(today(),state.weeklyCheckinSeen))return '';return renderCheckin(checkinData(),{dismissible:true,goal:userGoal()});}
function youView(){const tasks=todaysTasks(),now=today(),you=getYouData();
 const target=Number(state.basicProgramme?.days||state.fitnessProfile?.days)||null;
 const insightsHtml={
  insight:weeklyInsight({history:state.workoutHistory,device:you.device,dayNotes:state.dayNotes,today:now}),
  mood:moodCard(moodSeries(state.dayNotes,now)),
  checkin:renderCheckin(checkinData(),{goal:userGoal()}),
  training:trainingCard(workoutWeeks(state.workoutHistory,now),{streak:weekStreak(state.workoutHistory,now),target}),
  phone:opts=>phoneCard(screenWeek(you.device,now),opts),
  heatmap:renderHeatmap(state.workoutHistory,now),
  sleep:sleepCardHtml({plan:state.sleepPlan,nights:state.sleep||[],day:now,native:nativeHealthAvailable()}),
  recap:renderMonthRecap(monthRecap(state.workoutHistory,recapMonth||recapKey(now)),{canGoForward:(recapMonth||recapKey(now))<recapKey(now)})
 };
 return renderYouPage({insightsHtml,headerHtml:heading('You.','Small daily wins, without the pressure.'),date:today(),activity:activityToday(),stepGoal:state.goals.steps,dailyTasksTotal:tasks.length,dailyTasksDone:tasks.filter(checkboxDone).length,calendarHtml:youCalendarHtml(),layout:state.preferences?.youLayout||null,editing:youEditing});}
// v3.30: today's heart rate from Health Connect, when the person allowed it.
// Point a share of the way along the journey path (by length, to match the dash).
function journeyPoint(t){
 const segs=[[[10,70],[70,14],[120,14],[170,44]],[[170,44],[220,74],[270,86],[330,24]]],pts=[];
 for(const [a,b,c,d] of segs)for(let i=0;i<=60;i++){const u=i/60,v=1-u;pts.push([v*v*v*a[0]+3*v*v*u*b[0]+3*v*u*u*c[0]+u*u*u*d[0],v*v*v*a[1]+3*v*v*u*b[1]+3*v*u*u*c[1]+u*u*u*d[1]]);}
 const len=[0];for(let i=1;i<pts.length;i++)len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const goal=Math.max(0,Math.min(1,t))*len.at(-1);let k=len.findIndex(l=>l>=goal);if(k<=0)return {x:pts[0][0],y:pts[0][1]};
 const f=(goal-len[k-1])/((len[k]-len[k-1])||1);
 return {x:+(pts[k-1][0]+(pts[k][0]-pts[k-1][0])*f).toFixed(1),y:+(pts[k-1][1]+(pts[k][1]-pts[k-1][1])*f).toFixed(1)};
}
// v3.31: steps as a little journey to today's goal, plus this week's bars.
function stepsSheetHtml(){
 const goal=Math.max(1,n(state.goals.steps,8000)),day=today(),a=activityToday(),steps=n(a.steps),pct=Math.max(0,Math.min(1,steps/goal));
 const d=new Date(day+'T12:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));
 const week=Array.from({length:7},(_,i)=>{const x=new Date(d);x.setDate(d.getDate()+i);const key=localDateOf(x.getTime());return {key,label:x.toLocaleDateString('en-GB',{weekday:'short'}),steps:n(state.activity.find(r=>r.date===key)?.steps),future:key>day};});
 const max=Math.max(goal,...week.map(w=>w.steps))*1.08;
 const counted=week.filter(w=>!w.future&&w.steps>0),avg=counted.length?Math.round(counted.reduce((t,w)=>t+w.steps,0)/counted.length):0,hit=week.filter(w=>w.steps>=goal).length;
 const left=Math.max(0,goal-steps);
 const P='M10 70 C70 14, 120 14, 170 44 S270 86, 330 24',pos=journeyPoint(pct);
 return `<div class="steps-sheet">
 <p class="steps-big"><b>${num(steps)}</b> <span class="muted">/ ${num(goal)} steps</span></p>
 <p class="small muted steps-line">${left?`${num(left)} more to your goal${steps?'. Keep going.':''}`:'Goal reached. The flag is yours.'}</p>
 <div class="steps-journey" style="--pct:${Math.round(pct*100)}%"><svg viewBox="0 0 340 92" aria-hidden="true">
  <path d="${P}" class="sj-track"/><path d="${P}" class="sj-done" pathLength="100" stroke-dasharray="${(pct*100).toFixed(1)} 100"/>
  <line x1="330" y1="24" x2="330" y2="2" class="sj-pole"/><path d="M330 3 l13 5 l-13 5z" class="sj-flag"/>
  <circle cx="${pos.x}" cy="${pos.y}" r="7" class="sj-walker"/>
 </svg></div>
 <div class="steps-week" role="img" aria-label="Steps this week: ${week.map(w=>`${w.label} ${w.future?'not yet':num(w.steps)}`).join(', ')}. Goal ${num(goal)}.">
  <span class="sw-goal" style="bottom:${(goal/max*100).toFixed(1)}%"><em>Goal</em></span>
  ${week.map(w=>`<span class="sw-col"><span class="sw-bar ${w.key===day?'today':''} ${w.steps>=goal?'hit':''}" style="height:${w.future||!w.steps?0:Math.max(4,w.steps/max*100).toFixed(1)}%"></span><small class="${w.key===day?'today':''}">${escapeHtml(w.label)}</small></span>`).join('')}
 </div>
 <p class="small muted steps-stats">${counted.length?`Average ${num(avg)} a day this week · goal hit ${hit} time${hit===1?'':'s'}`:'Your week fills in as your steps come in.'}</p>
 <div class="row steps-actions">${nativeHealthAvailable()?`<button class="btn" data-action="refresh-steps">${svg('refresh','tiny-icon')} ${stepRefresh?'Syncing…':'Sync now'}</button>`:''}<button class="btn ghost" data-action="activity">Edit today</button></div>
</div>`;
}
// v3.31: the Home water bottle. Tap it for a glass; Undo takes the last one back.
function waterBottleHtml(w,step){
 const goal=Math.max(1,n(state.goals.water,2000)),pct=Math.max(0,Math.min(1,w/goal));
 const glasses=Math.max(1,Math.min(12,Math.ceil(goal/step))),full=Math.min(glasses,Math.floor(w/step+1e-6));
 const top=Math.round(196-(14+168*pct));
 const line=w>=goal?'Fully hydrated. Smug, but earned.':w>0?`${num(Math.max(0,goal-w))} ml to go`:'Day one of the water arc.';
 return `<section class="card water-bottle-card" aria-label="Water">
 <div class="wb-head"><span class="wb-icon">${svg('water','tiny-icon')}</span><div><h2 class="section-title">Water</h2><p class="small muted">${num(w)} of ${num(goal)} ml · ${line}</p></div>
 <button type="button" class="btn ghost wb-undo" data-action="water-minus" ${w>0?'':'disabled'} aria-label="Undo the last ${num(step)} ml">↶ Undo</button>
 <button type="button" class="btn ghost water-settings" data-action="water-config" aria-label="Water amount and goal">${svg('settings')}</button></div>
 <button type="button" class="wb-bottle" data-action="metric-water" aria-label="Add ${num(step)} ml of water. ${num(w)} of ${num(goal)} ml so far.">
  <svg viewBox="0 0 120 200" aria-hidden="true"><defs><clipPath id="wb-clip"><path d="M44 12h32v16c0 6 18 12 18 30v120c0 8-6 14-14 14H40c-8 0-14-6-14-14V58c0-18 18-24 18-30z"/></clipPath></defs>
  <rect x="42" y="3" width="36" height="12" rx="4" class="wb-cap"/>
  <g clip-path="url(#wb-clip)"><rect width="120" height="200" class="wb-glass"/><g transform="translate(0 ${top})"><path class="wb-water" d="M-60 0 q15 -6 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 v220 h-180z"/></g></g>
  <path d="M44 12h32v16c0 6 18 12 18 30v120c0 8-6 14-14 14H40c-8 0-14-6-14-14V58c0-18 18-24 18-30z" class="wb-outline"/>
  <text x="60" y="122" text-anchor="middle" class="wb-ml">${num(w)} ml</text></svg>
 </button>
 <div class="wb-drops" aria-hidden="true">${Array.from({length:glasses},(_,i)=>`<i class="${i<full?'on':''}">${svg('water','tiny-icon')}</i>`).join('')}</div>
 <p class="wb-hint small muted">Tap the bottle for +${num(step)} ml</p>
</section>`;
}
function heartRateLine(hr){
 if(!hr)return '';
 const parts=[hr.resting?`<b>${hr.resting}</b> resting`:'',hr.avg?`<b>${hr.avg}</b> average`:'',hr.max?`<b>${hr.max}</b> peak`:''].filter(Boolean);
 return parts.length?`<p class="hr-line" aria-label="Heart rate today in beats per minute"><span class="hr-dot" aria-hidden="true">♥</span> ${parts.join(' · ')} <small>bpm today</small></p>`:'';
}
// v3.30: other apps' workouts (via Health Connect) shown in the calendar, read-only.
function externalAsHistory(){return (state.externalWorkouts||[]).map(w=>({date:localDateOf(w.start),name:`${w.name} · ${w.from}`,durationMin:w.minutes,sets:0,external:true}));}
function localDateOf(ms){const d=new Date(ms);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function youRecords(){const you=getYouData();return {workoutHistory:[...state.workoutHistory,...externalAsHistory()],food:state.food,activity:state.activity,weights:state.weights,photos:state.photos,dayNotes:state.dayNotes,device:you.device,habits:you.habits,checks:you.checks};}
function youCalendarHtml(){
 const now=today();
 youSelected=youSelected&&youSelected<=now?youSelected:now;
 youMonth=youMonth||monthKey(youSelected);
 const records=youRecords();
 const overview=dayOverview(youSelected,records);
 // Progress photos load from this phone's storage the first time a day needs them.
 if(overview.photos.some(p=>!photoUrls.has(p.id))&&!youPhotoLoad)youPhotoLoad=loadPhotoUrls().catch(console.warn).finally(()=>{youPhotoLoad=null;if(tab==='you')render();});
 // One card: the month grid, or the chosen day with a close button back to it.
 if(youDayOpen)return renderDayDetail(overview,{today:now,photoUrlFor:id=>photoUrls.get(id)||null,closable:true,saved:noteSavedFor===overview.date});
 return renderCalendar({month:youMonth,selected:youDayOpen?youSelected:null,today:now,marksFor:date=>dayMarks(dayOverview(date,records))});
}
function checkWebReminders(){
 const now=new Date(),key=now.toISOString().slice(0,16);
 if(key===lastReminderMinute||!state)return;
 lastReminderMinute=key;
 for(const n of dueNow(state.reminders,now)){
  notify(n.title+'. '+n.body);
  if('Notification' in window&&Notification.permission==='granted'&&navigator.serviceWorker?.controller)
   navigator.serviceWorker.ready.then(reg=>reg.showNotification(n.title,{body:n.body,icon:'./icon.svg',tag:'recomp-'+n.kind})).catch(()=>{});
 }
}
async function saveDayNote(date,{text,mood}){
 if(!date||date>today())return;
 const note=cleanNote({text,mood});
 if(!note.text&&!note.mood)delete state.dayNotes[date];
 else state.dayNotes[date]={...note,updatedAt:new Date().toISOString()};
 state.dirty=true;await persist();
}
// Android only: read screen time quietly when You opens, plus the past week for averages.
async function refreshWellbeingQuietly(){
 if(Date.now()-lastWellbeingRefresh<5*60000)return;
 lastWellbeingRefresh=Date.now();
 const known=getYouData().device;let changed=false;
 const d=new Date(today()+'T12:00:00');
 for(let i=0;i<7;i++){
  const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  d.setDate(d.getDate()-1);
  if(i>0&&known[key])continue;
  try{rememberDeviceDay(await readAndroidWellbeingDay(key));changed=true;}catch{if(i===0)return;}
 }
 if(changed&&tab==='you')render();
}
// v3.17 Wear OS: the watch mirrors the workout and sends actions back.
const wearSync=createWearSync({onMessage:handleWatchMessage});
// v3.23 pinned workout notification (APK). Buttons call the same timer controls.
const workoutNotifier=createWorkoutNotifier({onAction:action=>{
 if(!state?.session)return;
 if(action==='skip-rest')timerControl('timer-skip');
 else if(action==='add-30'){timerControl('timer-plus');timerControl('timer-plus');}
 else if(action==='set-done'){const st=currentStep(state.session);if(st&&!state.session.rest)tickSet(st.ex,st.set);}
}});
function publishWear(){if(!wearSync.available||!state)return;wearSync.publish(()=>{const a=activityToday(),f=nutritionTotals(),g=state.goals||{};let accent='';try{accent=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();}catch{}
 return buildWearState(state.session||null,{steps:a.steps,stepsGoal:g.steps,kcal:f.calories,kcalGoal:g.calories,protein:f.protein,proteinGoal:g.protein},{accent});});}
// v3.19 "Recomp today" home-screen widget. Android only; quietly skipped elsewhere.
let widgetLast='',widgetTimer=null;
// The plans shown on the Workouts page, in up-next order (also used by the widget).
function visiblePlans(){return orderedWorkoutPlans((state.fitnessMode==='basic'?state.templates.filter(t=>isCustomPlan(t)||(state.basicProfile?Boolean(t.basicGenerated):(t.id==='A'||t.id==='B'))):state.personalPlanActive?state.templates.filter(t=>t.personalImported||isCustomPlan(t)):state.templates),state.workoutHistory);}
// Latest value of each measurement across all entries (stored in inches).
// Height falls back to the profile height, so it's prefilled the first time.
function lastMeasures(){
 const out={};
 for(const m of state.measurements||[])for(const [k,v] of Object.entries(m))if(k!=='id'&&k!=='date'&&v!==''&&v!=null&&Number(v)>0)out[k]=Number(v);
 const cm=n(state.fitnessProfile?.heightCm)||n(state.basicProfile?.heightCm);
 if(!out.height&&cm>0)out.height=Math.round(cm/2.54*10)/10;
 return out;
}
function widgetSnapshot(){
 const base=widgetSnapshotBase();
 // v3.30: extra fields for the Calories, Next workout, Quick log and Workout widgets.
 const plan=visiblePlans()[0];
 const next=plan?{name:plan.name,meta:[planMethod(plan),`${plan.items.length} exercise${plan.items.length===1?'':'s'}`].filter(Boolean).join(' · '),last:lastDoneText(plan,state.workoutHistory)}:null;
 const spec=state.session?workoutNotificationSpec(state.session):null;
 const live=spec?{name:String(state.session.name||'Workout').split(' · ')[0],exercise:spec.exercise||spec.title,text:spec.text,restEndsAt:spec.restEndsAt,canCompleteSet:Boolean(spec.canCompleteSet),done:spec.doneSets||0,total:spec.totalSets||0}:null;
 return {...base,next,live};
}
function widgetSnapshotBase(){
 const a=activityToday(),f=nutritionTotals(),g=state.goals||{},s=state.session,now=today();
 const water={water:Math.round(waterSum()),waterGoal:Math.round(n(g.water)),waterStep:Math.round(n(state.waterDefault,250)||250)};
 // v3.28: the widget leads with the plan that's up next, like the Workouts page.
 const plans=visiblePlans();
 if(s){const sets=s.exercises.flatMap(e=>e.sets);return {kicker:'WORKOUT IN PROGRESS',title:s.name,subtitle:`${sets.filter(x=>x.done).length} of ${sets.length} sets done · tap to continue`,startLabel:'Continue',steps:Math.round(a.steps||0),stepsGoal:Math.round(g.steps||0),kcal:Math.round(f.calories||0),kcalGoal:Math.round(g.calories||0),protein:Math.round(f.protein||0),proteinGoal:Math.round(g.protein||0),...water};}
 if(plans.length){const p=plans[0];return {kicker:'TODAY · UP NEXT',title:p.name,subtitle:[`${p.items.length} exercise${p.items.length===1?'':'s'}`,planMethod(p),lastDoneText(p,state.workoutHistory)].join(' · '),startLabel:'Start workout',steps:Math.round(a.steps||0),stepsGoal:Math.round(g.steps||0),kcal:Math.round(f.calories||0),kcalGoal:Math.round(g.calories||0),protein:Math.round(f.protein||0),proteinGoal:Math.round(g.protein||0),...water};}
 const weekStartIso=(()=>{const d=new Date(now+'T12:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return d.toISOString().slice(0,10);})();
 const thisWeek=(state.workoutHistory||[]).filter(w=>w.date>=weekStartIso&&w.date<=now).length;
 let title,subtitle;
 if(s){const sets=s.exercises.flatMap(e=>e.sets);title=`${s.name} in progress`;subtitle=`${sets.filter(x=>x.done).length} of ${sets.length} sets done`;}
 else{const last=[...(state.workoutHistory||[])].sort((x,y)=>String(y.date).localeCompare(String(x.date)))[0];
  title=thisWeek?`${thisWeek} workout${thisWeek===1?'':'s'} this week`:'No workouts yet this week';
  if(last){const days=Math.round((new Date(now+'T12:00:00')-new Date(last.date+'T12:00:00'))/86400000);subtitle=`Last: ${last.name} · ${days===0?'today':days===1?'yesterday':days+' days ago'}`;}else subtitle='Tap to plan your first session';}
 return {kicker:'RECOMP · TODAY',title,subtitle,startLabel:'Plan a workout',steps:Math.round(a.steps||0),stepsGoal:Math.round(g.steps||0),kcal:Math.round(f.calories||0),kcalGoal:Math.round(g.calories||0),protein:Math.round(f.protein||0),proteinGoal:Math.round(g.protein||0),...water};
}
// v3.28: water tapped on the home-screen widget, and its Start / Food buttons.
let widgetSyncing=false;
async function takeWidgetInput(){
 const p=globalThis.Capacitor?.Plugins?.RecompWidget;if(!p||!state||widgetSyncing)return;
 widgetSyncing=true;
 try{
  const r=await p.takePendingWater?.();
  const entries=(r?.entries||[]).filter(e=>n(e.ml)>0);
  if(entries.length){
   for(const e of entries){const d=new Date(n(e.at)||Date.now());const day=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;state.water.push({id:uid(),date:day,ml:Math.round(n(e.ml)),source:'widget'});}
   await commit();
   const total=entries.reduce((t,e)=>t+n(e.ml),0);notify(`${num(total)} ml of water added from your widget.`);
  }
  const a=(await p.takeAction?.())?.action;
  if(a)await runWidgetAction(a);
 }catch(err){console.warn('Widget hand-off failed:',err);}
 finally{widgetSyncing=false;}
}
async function runWidgetAction(action){
 if(action==='log-food'){launchNutrition('search',mealForHour());return;}
 if(action==='photo-meal'){launchNutrition('photo',mealForHour());return;}
 if(action==='start-workout'){
  if(state.session){resumeWorkout();return;}
  const plan=visiblePlans()[0];
  if(plan?.items?.length)beginWorkout(plan.id);else{tab='workouts';render();}
 }
}
function publishWidget(){
 const p=globalThis.Capacitor?.Plugins?.RecompWidget;if(!p?.updateToday||!state)return;
 clearTimeout(widgetTimer);
 widgetTimer=setTimeout(()=>{let json;try{json=JSON.stringify(widgetSnapshot());}catch(e){console.error(e);return;}if(json===widgetLast)return;widgetLast=json;Promise.resolve(p.updateToday({json})).catch(()=>{widgetLast='';});},800);
}
async function handleWatchMessage(m){
 const s=state?.session;
 if(m.path==='/recomp/hr'){if(s&&addHeartRate(s,m.bpm)){for(const el of document.querySelectorAll('.wear-hr'))el.textContent='♥ '+s.heartRate.last;if(!document.querySelector('.wear-hr'))render();}return;}
 if(m.path!=='/recomp/action'||!s)return;
 const ex=Number(m.ex),set=Number(m.set),target=s.exercises?.[ex]?.sets?.[set];
 switch(m.type){
  case 'complete-set':if(target&&!target.done){if(s.hold?.ex===ex)s.hold=null;tickSet(ex,set);haptic('success');}break;
  case 'hold-start':{const e=s.exercises?.[ex];const seconds=holdSecondsFor(e,target);if(!seconds||target?.done)break;s.hold={ex,set,totalSeconds:seconds,endsAt:Date.now()+seconds*1000,remainingMs:seconds*1000,paused:false};s.rest=null;restSheet=false;render();await persist();break;}
  case 'hold-stop':if(s.hold){s.hold=null;render();await persist();}break;
  case 'rest-plus':if(s.rest)timerControl('timer-plus');break;
  case 'rest-plus-30':if(s.rest){timerControl('timer-plus');timerControl('timer-plus');}break;
  case 'rest-skip':if(s.rest)timerControl('timer-skip');break;
 }
}
function render(){publishWear();publishWidget();try{workoutNotifier.sync(state?.session||null);}catch(e){console.warn(e);}const focusedGoal=tab==='settings'&&document.activeElement?.closest?.('#settings-goals')?document.activeElement.name:null;foodMenuOpen=false;applyTheme();const active=Boolean(state.session&&!state.session.minimized&&tab==='workouts');document.body.classList.toggle('screen-mode',active);
// The bottom dock is mounted once on document.body and never rebuilt with page content.
let section=active?activeWorkoutView():({home:homeView,workouts:workoutView,nutrition:nutritionView,body:bodyView,you:youView,settings:settingsView}[tab]||homeView)();
$('#app').innerHTML=svgSymbols+`<div class="layout"><aside class="sidebar"><div class="brand"><span class="brand-mark"><svg class="big-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 13h4l2.5-6 4 11 3-8 2 3h3.5"/></svg></span><span class="brand-name">recomp<span style="color:var(--accent)">.</span></span></div>${navHtml()}<div class="sidebar-foot"><div class="row">${svg('cloud','tiny-icon')} Offline-first personal tracker</div><p>Version 2.7 · Preview</p></div></aside><main data-page="${tab}" class="main ${active?'workout-focus-shell':''}">${section}</main></div>${!active&&(tab==='nutrition'||(tab==='body'&&!photoComparing)||tab==='workouts')?quickAddHtml():''}${state.session&&!active?`<div class="floating-workout${tab==='workouts'&&!historyPanel?' on-workouts near-notice':''}" role="button" tabindex="0" data-action="resume-workout" aria-label="Resume ${escapeHtml(state.session.name)}">${svg('dumbbell')}<span class="mini-workout-copy"><b>Workout in progress</b><span class="muted mini-workout-details">${escapeHtml(workoutNameParts(state.session.name)[0])}</span></span><strong class="elapsed mini-workout-time">${elapsed(state.session.startedAt)}</strong><button type="button" class="mini-workout-stop" data-action="stop-workout" aria-label="Stop workout" title="Stop workout">${svg('stop','tiny-icon')}</button></div>`:''}${waterCelebration&&tab==='home'&&!modal?`<div class="water-cheers" role="status" aria-live="polite"><span class="cheers-bubbles" aria-hidden="true">✧ ✦ ✧</span><div><b>Cheers! +${num(waterCelebration.ml)} ml 💧</b><small>Another sip, another win.</small></div><button class="btn water-undo" data-action="undo-water">Undo</button></div>`:''}${taskCelebration?taskWinView():''}${restOverlay()}${modalView()}${confirmation?confirmationHtml(confirmation):''}`;
syncDock(!active);
syncRestFloat(active);
void hydrateExerciseArt(document.getElementById('app'));
for(const h of document.querySelectorAll('[data-heatmap-scroll]'))h.scrollLeft=h.scrollWidth;
if(active)resetScrollChrome();
if(active)updateWorkoutScrollHeader();
watchSessionNotice();
if(active)playWorkoutMotion();else lastWorkoutPct=null;
if(focusedGoal)document.getElementById('goal-'+focusedGoal)?.focus({preventScroll:true});
if(bodyPanel==='photos'&&tab==='body')updateCompare();
workoutBackGuard?.arm();
refreshMotionClock(Boolean(state.session),timerTick);
// Animate only when the screen or body tab changes, not after every set tick,
// food entry, goal update, or asynchronous catalogue refresh.
if(!modal && !confirmation){
 const pageKey=tab+(tab==='body'?':'+bodyPanel:'')+(tab==='workouts'?':'+(historyPanel||'plans'):'')+(active?':active:'+state.session.id:'');
 if(pageKey!==lastMotionPage){
  lastMotionPage=pageKey;
  const page=document.querySelector('.main');
  runMotion('playPageBody',page);
  runMotion('playPageTitle',page);
  if(tab==='workouts'&&!historyPanel&&!active)runMotion('playProgrammeCards',page);
  else if(tab==='body'&&bodyPanel==='measurements')runMotion('playBodyTrend',page);
 }
}
refreshMotionClock(Boolean(state.session),timerTick);
}
async function handleAndroidBack(){
 if(!state)return;
 // The Advanced journey sits above everything: Back steps to the previous
 // stage, and on the first stage saves the draft and closes it.
 const journey=document.getElementById('recomp-personal-journey');
 if(journey){(journey.querySelector('[data-journey-back]:not([disabled])')||journey.querySelector('[data-journey-close]'))?.click();return;}
 // Food search and the meal planner draw their own overlays: step back inside
 // them first, then close them, before anything else happens.
 const sheet=document.querySelector('.nf-overlay,.mp-overlay');
 if(sheet){
  const inner=sheet.querySelector('[data-nf="back"]:not([hidden]):not([disabled])');
  if(inner)inner.click();
  else document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
  return;
 }
 const workoutFocused=Boolean(state.session&&!state.session.minimized&&tab==='workouts');
 const step=nextBackStep({confirmation:Boolean(confirmation),modal:Boolean(modal),restSheet,foodMenuOpen,fanOpen,musclePage,workoutFocused,historyPanel,settingsPage,photoComparing,dayOpen:Boolean(youDayOpen),previousPage:pageTrail.previous(),tab});
 switch(step){
  case 'close-confirmation':settleConfirmation(false);return;
  case 'close-modal':
   if(modal?.type==='meal-guide-item'&&modal.returnTo==='meal-guide'){modal={type:'meal-guide'};render();return;}
   if(modal?.type==='photo-guide')stopGuideCamera().catch(console.warn);
   leaveFoodModal().catch(console.warn);
   modal=null;render();return;
  case 'close-rest':restSheet=false;render();return;
  case 'close-food-menu':toggleFoodMenu(false);return;
  case 'close-muscle-page':musclePage=false;window.scrollTo({top:0,behavior:'instant'});render();return;
  case 'minimise-workout':
   musclePage=false;pageTrail.clear();
   motionChange(()=>{state.session.minimized=true;restSheet=false;tab='home';state.lastTab='home';render();},'minimize');
   haptic('tap');await persist();return;
  case 'close-history':historyPanel=null;window.scrollTo({top:0,behavior:'instant'});render();return;
  case 'close-settings-page':settingsPage=null;window.scrollTo({top:0,behavior:'instant'});render();return;
  case 'close-fan':fanOpen=false;render();return;
  case 'close-photo-compare':photoComparing=false;window.scrollTo({top:0,behavior:'instant'});render();return;
  case 'close-day':youDayOpen=false;render();return;
  case 'previous-page':setTab(pageTrail.pop(),null,{fromBack:true});return;
  case 'home':pageTrail.clear();setTab('home',null,{fromBack:true});return;
  case 'ask-exit':{
   const leave=await confirmInApp('Your workouts and logs are saved on this phone.',{title:'Exit Recomp?',approveLabel:'Yes, exit',cancelLabel:'No',danger:false});
   if(leave){await persist().catch(console.error);window.Capacitor?.Plugins?.App?.exitApp?.();}
   return;
  }
 }
}
function setTab(dest,swipeDirection=null,{fromBack=false}={}){toggleFoodMenu(false);resetScrollChrome();
 if(tab===dest)return;
 if(!fromBack)pageTrail.leave(tab);
 if(dest==='settings'||tab==='settings')settingsPage=null;
 fanOpen=false;photoComparing=false;youDayOpen=false;
 const order=['home','workouts','nutrition','body','you'];
 const direction=swipeDirection??(order.indexOf(dest)>=order.indexOf(tab)?1:-1);
 historyPanel=null;
 pageHistory?.visit(dest);
 motionChange(()=>{window.scrollTo({top:0,behavior:'instant'});tab=dest;planActionsId=null;mealGuideActionsId=null;state.lastTab=dest;render();},'tab',direction);
 runMotion('playNavigationFeedback',document.body);
 haptic('tap');put('state',state).catch(console.error);
 if(dest==='you'&&isNativeWellbeingAvailable())refreshWellbeingQuietly().catch(console.warn);
}
function beginWorkout(id){
 const template=templateById(id);if(!template)return;
 if(state.fitnessMode==='basic' && !isCustomPlan(template) && !(state.basicProfile?template.basicGenerated:['A','B'].includes(id)))return;
 if(state.session){pendingPlanSwitch(id);return;}
 if(!template.items.length){notify('Add an exercise to this plan first.');return;}
 motionChange(()=>{window.scrollTo({top:0,behavior:'instant'});state.session={id:uid(),name:template.name,templateId:id,startedAt:Date.now(),minimized:false,instructions:template.notes||'',groupSettings:structuredClone(template.groupSettings||{}),exercises:buildWorkoutExercises(template),activeIndex:0,rest:null,warmupStatus:'pending'};exerciseOpen=0;tab='workouts';state.lastTab='workouts';render();},'expand');
 haptic('success');persist().catch(console.error);
}
let restAlertsPrepared=false;
function setRest(exIndex){const s=state.session,e=s.exercises[exIndex];s.rest={exerciseIndex:exIndex,endsAt:Date.now()+e.restSeconds*1000,paused:false,remainingMs:e.restSeconds*1000,id:uid()};restAlertedFor=null;restSheet=true;
 if(!restAlertsPrepared){restAlertsPrepared=true;void prepareRestAlerts();}}
function tickSet(exI,setI){
 const s=state.session,e=s?.exercises?.[exI],set=e?.sets?.[setI];if(!set)return;
 const groups=s.giantView==='detailed'?[]:getGiantGroups(s);
 const group=groups.find(g=>g.items.some(item=>item.index===exI));
 const roundWasDone=group?isRoundDone(group,setI):false;
 const allGroups=getGiantGroups(s),ownGroup=allGroups.find(g=>g.items.some(item=>item.index===exI));
 const groupFullyDone=g=>g.items.every(({exercise})=>exercise.sets.every(x=>x.done));
 const ownWasDone=ownGroup?groupFullyDone(ownGroup):false;
 set.done=!set.done;
 set.completedAt=set.done?new Date().toISOString():null;
 workoutMotion={ex:exI,set:setI,done:set.done,from:s.activeIndex};
 set.exerciseName=set.done?e.name:null;
 if(group){
  // The same saved set is used in both views. Advance A1 → A2 → A3, then round 2.
  // Never mark any other set complete automatically.
  const current={group:group.id,round:setI,index:exI};
  if(set.done){
   haptic('check');
   const roundNowDone=isRoundDone(group,setI);
   if(!roundWasDone&&roundNowDone&&setI<group.rounds-1){
    // FTS did not specify a fixed rest. This is a skippable 60 s suggestion.
    const seconds=group.custom?Math.max(0,Math.min(900,Number(group.restSeconds)||0)):
     group.kind==='single'&&/(?:EMOM|every minute)/i.test(String(e.targetLabel||'')+' '+String(e.notes||''))?0:
     group.kind==='single'&&e.restSeconds>0?e.restSeconds:60;
    if(seconds>0)s.rest={exerciseIndex:exI,endsAt:Date.now()+seconds*1000,
     paused:false,remainingMs:seconds*1000,totalSeconds:seconds,id:uid(),
     suggested:true,giantGroup:group.id,round:setI};
    restSheet=false;restAlertedFor=null;
   }
   const next=nextIncompleteStep(groups,current);
   if(s.groupBreak&&group.id===s.groupBreak.to)s.groupBreak=null;
   s.giantCursor=next||current;
   s.activeIndex=s.giantCursor.index;exerciseOpen=s.giantCursor.index;
  }else{s.giantCursor=current;s.activeIndex=exI;exerciseOpen=exI;}
 }else if(set.done){
  // Keep the established per-exercise workflow for non-giant sets / Detailed View.
  haptic('check');
  const all=e.sets.every(x=>x.done);
  if(all){s.rest=null;restSheet=false;const next=s.exercises.findIndex((x,i)=>i>exI&&x.sets.some(a=>!a.done));
   if(next!==-1){s.activeIndex=next;exerciseOpen=next;}
   else{const first=s.exercises.findIndex(x=>x.sets.some(a=>!x.done));if(first!==-1){s.activeIndex=first;exerciseOpen=first;}}
  }else if(e.restSeconds>0)setRest(exI);
 }
 // v3.29.1: a whole group just finished (in either view, in any order) and another
 // still has work. Start the rest at once and show what the next group needs.
 if(ownGroup&&set.done&&!ownWasDone&&groupFullyDone(ownGroup)){
  const at=allGroups.indexOf(ownGroup);
  const nextGroup=[...allGroups.slice(at+1),...allGroups.slice(0,at)].find(g=>!groupFullyDone(g));
  if(nextGroup){
   const seconds=ownGroup.custom?Math.max(0,Math.min(900,Number(ownGroup.restSeconds)||90)):90;
   s.rest={exerciseIndex:exI,endsAt:Date.now()+seconds*1000,paused:false,remainingMs:seconds*1000,totalSeconds:seconds,id:uid(),suggested:true,giantGroup:nextGroup.id,groupBreak:true};
   s.groupBreak={from:ownGroup.id,to:nextGroup.id,at:Date.now()};
   const first=nextGroup.items[0]?.index;
   if(Number.isInteger(first)){s.giantCursor={group:nextGroup.id,round:0,index:first};s.activeIndex=first;exerciseOpen=first;}
   restSheet=false;restAlertedFor=null;
   setTimeout(()=>document.querySelector('.giant-break')?.scrollIntoView({behavior:'smooth',block:'start'}),120);
  }
 }
 // Last set of the whole workout: save straight away. The summary keeps an Undo.
 if(set.done&&s.exercises.length&&s.exercises.every(x=>x.sets.length&&x.sets.every(y=>y.done))){
  s.rest=null;s.hold=null;restSheet=false;
  finishWorkout({confirmed:true,auto:true}).catch(console.error);return;
 }
 persist().then(render).catch(console.error);
}
// Undo moves one saved entry back to the active workout; it keeps each completed set.
async function restoreFinishedSession(id){
 if(state.session){notify('Finish or discard the current workout before reopening saved history.');return false;}
 const record=state.workoutHistory.find(item=>String(item.id)===String(id));
 if(!record){notify('Saved workout not found.');return false;}
 const session=reopenCompletedWorkout(record,templateById(record.templateId),Date.now());
 if(!session){notify('This old history entry cannot be reopened.');return false;}
 state.session={id:uid(),...session};state.workoutHistory=state.workoutHistory.filter(item=>item!==record);
 tab='workouts';state.lastTab='workouts';historyPanel=null;modal=null;restSheet=false;
 exerciseOpen=state.session.activeIndex||0;window.scrollTo({top:0,behavior:'instant'});
 await commit();notify('Workout reopened. Edit your sets and finish again when ready.');return true;
}
async function eraseLocalFitnessData(){
 // Do not remove the independently hosted optional Supabase backup.
 localStorage.removeItem('recomp-auto-sync');
 await clearAllLocalRecords();
 for(const url of photoUrls.values())URL.revokeObjectURL(url);
 photoUrls.clear();
 for(let index=localStorage.length-1;index>=0;index--){
  const key=localStorage.key(index);
  if(key?.startsWith('recomp-'))localStorage.removeItem(key);
 }
 cloud.signOut();
 state=INITIAL();tab='home';state.lastTab='home';modal=null;historyPanel=null;restSheet=false;
 settingsCloudOpen=false;exerciseOpen=null;goalDraft=null;foodMenuOpen=false;
 await put('state',state);
 window.scrollTo({top:0,behavior:'instant'});render();
 notify('Local fitness data cleared. Built-in workout plans remain available.');
}
async function finishWorkout({confirmed=false,auto=false}={}){if(!state.session)return;const s=state.session;const done=s.exercises.flatMap(e=>e.sets.filter(x=>x.done).map(set=>({...set,exercise:set.exerciseName||e.name})));if(!done.length){notify('Complete at least one set before finishing');return;}if(!confirmed&&!await confirmInApp('Finish this workout and save your completed sets?',{title:'Finish workout?',approveLabel:'Save workout',danger:false}))return;const minutes=Math.max(1,Math.round((Date.now()-s.startedAt)/60000));const volume=done.reduce((v,x)=>v+n(x.kg)*n(x.reps),0);const historyId=uid();const pbs=personalBests(state.workoutHistory,s.exercises);const prevSession=s.templateId?[...state.workoutHistory].reverse().find(h=>h.templateId===s.templateId):null;const prev=prevSession?{volume:n(prevSession.volume),sets:n(prevSession.sets),duration:n(prevSession.durationMin),date:prevSession.date}:null;state.workoutHistory.push({id:historyId,templateId:s.templateId,date:today(),name:s.name,startedAt:s.startedAt,endedAt:Date.now(),durationMin:minutes,sets:done.length,volume,exercises:s.exercises,sessionDetails:saveSessionDetails(s),heartRate:heartRateSummary(s)});rememberWorkoutSets(s);state.session=null;restSheet=false;tab='workouts';state.lastTab='workouts';modal={type:'workout-summary',historyId,duration:minutes,volume,sets:done.length,pbs,auto,prev};await commit();runMotion('playWorkoutSuccess',document.getElementById('recomp-workout-win'));}
function timerControl(action){const r=state.session?.rest;if(!r)return;const leftMs=r.paused?r.remainingMs:Math.max(0,r.endsAt-Date.now());if(action==='timer-plus'||action==='timer-minus'){let newMs=Math.max(0,leftMs+(action==='timer-plus'?15000:-15000));if(!newMs){state.session.rest=null;restSheet=false;}else if(r.paused)r.remainingMs=newMs;else r.endsAt=Date.now()+newMs;}
if(action==='timer-pause'){if(r.paused){r.paused=false;r.endsAt=Date.now()+r.remainingMs;}else{r.remainingMs=leftMs;r.paused=true;}}
if(action==='timer-skip'){state.session.rest=null;restSheet=false;}
persist().then(render);}
let audioContext;
// Small, synthesised UI sounds. Never load audio files or transmit any user data.
function playUiSound(kind='tap',force=false){
 if(!force && state?.preferences?.appSounds===false)return;
 try{
  const AudioAPI=window.AudioContext||window.webkitAudioContext;
  if(!AudioAPI)return;
  audioContext=audioContext||new AudioAPI();
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  const notes={
   tap:[[0,520,610,.065,.024]],
   navigate:[[0,360,490,.075,.027]],
   check:[[0,570,760,.09,.033]],
   uncheck:[[0,590,420,.09,.024]],
   success:[[0,520,630,.11,.037],[.09,780,980,.13,.034]],
   celebrate:[[0,540,660,.13,.06],[.12,680,840,.15,.055],[.24,850,1080,.22,.058]]
  }[kind]||[[0,520,610,.065,.024]];
  const now=audioContext.currentTime+.01;
  for(const [offset,from,to,duration,volume] of notes){
   const t=now+offset,osc=audioContext.createOscillator(),gain=audioContext.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
   gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(volume,t+.012);
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
   osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+duration+.015);
  }
 }catch(err){console.warn('App sound unavailable',err);}
}
function playWaterSound(force=false){
 if(!force && state?.preferences?.waterSound===false)return;
 try{
  const AudioAPI=window.AudioContext||window.webkitAudioContext;
  if(!AudioAPI)return;
  audioContext=audioContext||new AudioAPI();
  // Unlock audio synchronously in the tap's user gesture, before any async save.
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  const at=audioContext.currentTime+.008;
  for(const [i,startHz,endHz] of [[0,680,400],[1,520,300]]){
   const t=at+i*.12,osc=audioContext.createOscillator(),gain=audioContext.createGain();
   osc.type='sine';osc.frequency.setValueAtTime(startHz,t);osc.frequency.exponentialRampToValueAtTime(endHz,t+.14);
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.055,t+.015);
   gain.gain.exponentialRampToValueAtTime(.0001,t+.18);
   osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+.19);
  }
 }catch(e){console.warn('Water sound unavailable',e);}
}
// v3.30: "2 eggs · 100 g" when logged by count, otherwise the weight.
function foodAmountLabel(f){
 const g=n(f.grams);
 if(n(f.pieces)>0)return `${num(f.pieces)} ${escapeHtml(f.pieceLabel||'pieces')}${g?` · ${num(g)} g`:''} · `;
 return g?`${num(g)} g · `:'';
}
function restSoundSettingsHtml(){
 const p=state.preferences||{},current=validRestSound(p.restSound),off=p.restAlertSound===false;
 return `<div class="section-head"><h2 class="section-title">Rest timer sound</h2></div><div class="card stack rest-sound-card"><p class="small muted" style="margin:0">Plays when your rest ends. On the phone app it also plays from the notification when Recomp isn't on screen.</p><div class="rest-sound-list ${off?'is-off':''}" role="radiogroup" aria-label="Rest timer sound">${Object.entries(REST_SOUNDS).map(([id,x])=>`<div class="rest-sound-row ${id===current?'on':''}"><label><input type="radio" name="rest-sound" value="${id}" ${id===current?'checked':''} ${off?'disabled':''}/><span><b>${escapeHtml(x.label)}</b><small>${escapeHtml(x.blurb)}</small></span></label><button type="button" class="rest-sound-play" data-action="preview-rest-sound" data-sound="${id}" aria-label="Play ${escapeHtml(x.label)}">${svg('volume','tiny-icon')}</button></div>`).join('')}</div><label class="check-task"><input class="checkbox" type="checkbox" id="enable-rest-sound" ${off?'':'checked'}/> Play a sound when rest ends <span class="small muted">· off means vibrate only</span></label><label class="check-task"><input class="checkbox" type="checkbox" id="enable-rest-ticks" ${p.restTicks===false?'':'checked'} ${off?'disabled':''}/> Soft ticks for the last 3 seconds</label><button class="btn" data-action="notification-permission">${svg('bell','tiny-icon')} Allow notifications</button></div>`;
}
// v3.30: the rest-over sound is the one picked in Settings → Feel and sound.
function chime(){if(state?.preferences?.restAlertSound!==false)playRestSound(validRestSound(state?.preferences?.restSound));try{navigator.vibrate?.([150,80,150]);}catch{}}
function holdTick(s){const h=s.hold;if(!h)return;const left=holdRemainingMs(h);for(const el of document.querySelectorAll('.hold-clock')){const t=Math.ceil(left/1000);el.textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0');}
 if(!h.paused&&left<=0){s.hold=null;void chime();haptic('success',true);const set=s.exercises[h.ex]?.sets?.[h.set];if(set&&!set.done)tickSet(h.ex,h.set);else persist().then(render);}}
// v3.16 floating frosted-glass rest bar. Stays on screen while you scroll the workout.
// Mounted on document.body, outside .main: .main uses CSS containment, which would
// pin a fixed element to the page content instead of the screen.
function syncRestFloat(workoutOnScreen){
 let root=document.getElementById('rest-float-root');
 if(!root){root=document.createElement('div');root.id='rest-float-root';document.body.appendChild(root);}
 const s=state?.session,show=Boolean(workoutOnScreen&&s?.rest&&!restSheet);
 document.documentElement.classList.toggle('has-rest-float',show);
 const next=show?floatingRest(s):'';
 if(!show){root.innerHTML='';return;}
 if(!root.firstElementChild){root.innerHTML=next;return;}
 const tmp=document.createElement('div');tmp.innerHTML=next;
 // Keep the existing pill so its entry animation doesn't replay on every render.
 root.querySelector('.rest-float-progress')?.setAttribute('data-rest-total',tmp.querySelector('.rest-float-progress').getAttribute('data-rest-total'));
 root.querySelector('.rest-float-progress')?.setAttribute('stroke-dashoffset',tmp.querySelector('.rest-float-progress').getAttribute('stroke-dashoffset'));
 const t=root.querySelector('.inline-timer');if(t)t.textContent=tmp.querySelector('.inline-timer').textContent;
}
function floatingRest(s){const total=Math.max(1,n(s.rest.totalSeconds??s.exercises?.[s.rest.exerciseIndex]?.restSeconds,60)),left=restLeft(),f=Math.max(0,Math.min(1,left/total));
 return `<div class="rest-float" role="timer" aria-label="Rest timer"><button type="button" class="rest-float-main" data-action="open-rest" aria-label="Open the full rest timer"><svg class="rest-float-ring" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5" class="rest-float-track"/><circle cx="18" cy="18" r="15.5" class="rest-float-progress" data-rest-total="${total}" stroke-dasharray="97.4" stroke-dashoffset="${(97.4*(1-f)).toFixed(1)}"/></svg><span class="rest-float-text"><small>Rest</small><strong class="inline-timer">${clock(left)}</strong></span></button><span class="rest-float-actions"><button type="button" class="rest-float-btn" data-action="timer-plus" aria-label="Add 15 seconds">+15</button><button type="button" class="btn primary rest-float-btn is-skip" data-action="timer-skip">Skip</button></span></div>`;}
function timerTick(){const s=state?.session;if(!s)return;holdTick(s);for(const el of document.querySelectorAll('.elapsed'))el.textContent=elapsed(s.startedAt);if(s.rest){let remaining=restLeft();for(const el of document.querySelectorAll('.inline-timer,#main-timer'))el.textContent=clock(remaining);for(const ring of document.querySelectorAll('.rest-float-progress')){const tot=Number(ring.dataset.restTotal)||60;ring.setAttribute('stroke-dashoffset',(97.4*(1-Math.max(0,Math.min(1,remaining/tot)))).toFixed(1));}const ringBar=document.getElementById('rest-ring-bar');if(ringBar)ringBar.style.strokeDashoffset=(REST_CIRC*(1-restFraction())).toFixed(1);if(remaining>0&&remaining<=3&&!s.rest.paused&&state.preferences?.restTicks!==false&&state.preferences?.restAlertSound!==false){const key=s.rest.id+':'+Math.ceil(remaining);if(restTickedFor!==key){restTickedFor=key;playTick();}}if(remaining<=0&&!s.rest.paused){let id=s.rest.id;if(restAlertedFor!==id){restAlertedFor=id;if(Date.now()-num(s.rest.endsAt)<5000)chime();notify('Rest over. The bar misses you.');if(typeof Notification !== 'undefined' && Notification.permission==='granted' && navigator.serviceWorker?.controller){navigator.serviceWorker.ready.then(reg=>reg.showNotification('Rest complete',{body:'You’re ready for your next set.',icon:'./icon.svg',tag:'rest-complete'})).catch(()=>{});}}
s.rest=null;restSheet=false;persist().then(render);}}}

async function loadPhotoUrls(){for(const p of state.photos){if(photoUrls.has(p.id))continue;try{let blob=await getPhoto(p.id);if(!blob && p.cloudPath && cloud.getSession() && navigator.onLine){blob=await cloud.downloadPhoto(p.cloudPath);await putPhoto(p.id,blob);}if(blob)photoUrls.set(p.id,URL.createObjectURL(blob));}catch(err){console.warn('Photo unavailable',err);}}}
function makePhotoJpeg(file){return new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{try{const scale=Math.min(1,1400/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);canvas.toBlob(blob=>{URL.revokeObjectURL(url);blob?resolve(blob):reject(new Error('Could not process photo'));},'image/jpeg',.82);}catch(e){URL.revokeObjectURL(url);reject(e);}};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Unsupported photo format'));};img.src=url;});}
async function download(name,blob){const url=URL.createObjectURL(blob),anchor=document.createElement('a');anchor.href=url;anchor.download=name;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);}
function toDataUrl(blob){return new Promise((res,rej)=>{let reader=new FileReader();reader.onload=()=>res(reader.result);reader.onerror=()=>rej(reader.error);reader.readAsDataURL(blob);});}
async function backupText(){
 const photos=[];for(const p of state.photos){const blob=await getPhoto(p.id);if(blob)photos.push({id:p.id,date:p.date,view:p.view,data:await toDataUrl(blob)});}
 return JSON.stringify(buildBackup(state,{photos,youLocal:getYouRaw(),settings:readPortableSettings()}));
}
const nativeFilesystem=()=>window.Capacitor?.isNativePlatform?.()?window.Capacitor?.Plugins?.Filesystem:null;
const nativeDrive=()=>window.Capacitor?.isNativePlatform?.()?window.Capacitor?.Plugins?.RecompDrive:null;
// v3.24: when Google Drive is connected, the same backup also goes to a
// "Recomp backups" folder in Drive. Recomp can only see files it made there.
async function uploadToDrive(text,{interactive=false}={}){
 const drive=nativeDrive();
 if(!drive||!state.driveBackup?.connected)return null;
 const cfg=autoBackupSettings(state.autoBackup);
 try{
  const r=await drive.upload({name:autoBackupName(),text,keep:cfg.keep,interactive});
  state.lastDriveBackupAt=new Date().toISOString();state.driveBackupError=null;
  return r;
 }catch(error){state.driveBackupError=String(error?.message||error).slice(0,160);throw error;}
}
let autoBackupRunning=false;
// APK: write a backup to Documents/Recomp without asking. Quiet unless it fails
// on a manual run. The website can't save silently, so it only reminds.
async function runAutoBackup({manual=false}={}){
 const fs=nativeFilesystem();
 if(!fs||autoBackupRunning)return false;
 const cfg=autoBackupSettings(state.autoBackup);
 if(!manual&&(!cfg.enabled||!hasPersonalData()||!autoBackupDue(state.lastAutoBackupAt,cfg.frequency)))return false;
 autoBackupRunning=true;
 try{
  if(manual)notify('Backing up…');
  const text=await backupText();
  let result=null,localError=null,drive=null,driveError=null;
  try{result=await writeAutoBackup(fs,text,{keep:cfg.keep});}catch(e){localError=e;}
  try{drive=await uploadToDrive(text,{interactive:manual});}catch(e){driveError=e;}
  if(!result&&!drive)throw localError||driveError||Error('Backup failed');
  const at=new Date().toISOString();
  state.lastAutoBackupAt=at;state.lastExportAt=at;
  if(result){state.lastAutoBackupPath=result.path;state.lastAutoBackupError=null;}else state.lastAutoBackupError=String(localError?.message||localError).slice(0,160);
  await persist();if(tab==='settings'||tab==='home')render();
  if(manual)notify(drive&&result?'Backed up to your phone and Google Drive.':drive?'Backed up to Google Drive.':driveError?`Saved on your phone. Drive: ${state.driveBackupError}`:`Backed up to ${result.path}.`);
  return true;
 }catch(error){
  state.lastAutoBackupError=String(error?.message||error).slice(0,160);
  await persist().catch(()=>{});
  if(manual)notify('Could not save the backup automatically. Use Export backup instead.');
  console.warn('Automatic backup failed:',error);
  return false;
 }finally{autoBackupRunning=false;}
}
function webBackupDue(){
 if(nativeFilesystem())return false;
 const cfg=autoBackupSettings(state.autoBackup);
 return cfg.enabled&&hasPersonalData()&&autoBackupDue(state.lastExportAt,cfg.frequency)&&state.backupNudgeDismissed!==today();
}
function autoBackupCardHtml(){
 const cfg=autoBackupSettings(state.autoBackup),native=Boolean(nativeFilesystem());
 const last=native?state.lastAutoBackupAt:state.lastExportAt;
 const when=last?new Date(last).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Not yet';
 const where=native?`Saved to <b>${escapeHtml(state.lastAutoBackupPath?state.lastAutoBackupPath.replace(/\/[^/]*$/,''):'Documents/Recomp')}</b> on this phone. The newest ${cfg.keep} copies are kept, and they stay even if you uninstall Recomp.`:'Browsers can’t save files on their own, so Recomp reminds you on the Home screen when a backup is due. One tap downloads it.';
 return `<div class="card auto-backup-card"><div class="row space"><b>Automatic backups</b><button type="button" class="you-toggle ${cfg.enabled?'is-on':''}" data-action="auto-backup-toggle" role="switch" aria-checked="${cfg.enabled}" aria-label="Automatic backups"><span></span></button></div>
 <p class="small muted">${where}</p>
 <div class="auto-backup-grid"><label class="label" for="auto-backup-frequency">How often</label><select id="auto-backup-frequency" class="input" data-change="auto-backup-frequency" ${cfg.enabled?'':'disabled'}>${Object.keys(FREQUENCIES).map(k=>`<option value="${k}" ${k===cfg.frequency?'selected':''}>${k==='daily'?'Every day':'Every week'}</option>`).join('')}</select></div>
 <div class="auto-backup-status"><span>Last backup</span><b>${escapeHtml(when)}</b></div>
 ${state.lastAutoBackupError&&native?`<p class="hint warning" role="status">Last try failed: ${escapeHtml(state.lastAutoBackupError)}</p>`:''}
 ${native&&nativeDrive()?driveBackupRowHtml():''}
 <button class="btn block" data-action="${native?'auto-backup-now':'export-backup'}">${svg('download','tiny-icon')} Back up now</button></div>`;
}
function driveBackupRowHtml(){
 const d=state.driveBackup||{},on=Boolean(d.connected);
 const last=state.lastDriveBackupAt?new Date(state.lastDriveBackupAt).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'Not yet';
 return `<div class="drive-row"><div class="drive-row-head"><span class="drive-logo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8.2 3h7.6l6.2 10.7-3.8 6.6H5.8L2 13.7z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.2 3l5.8 10.7H22M2 13.7h12l-3.8 6.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></span><div><b>Google Drive</b><small>${on?`Also saved to <b>Recomp backups</b> in your Drive · last upload ${escapeHtml(last)}`:'Also keep a copy in your Google Drive, automatically.'}</small></div>${on?'<span class="conn-pill on">On</span>':''}</div>
 ${state.driveBackupError&&on?`<p class="hint warning" role="status">${escapeHtml(state.driveBackupError)}</p>`:''}
 <div class="conn-actions">${on?`<button class="btn ghost danger" data-action="drive-disconnect">Disconnect Drive</button>`:`<button class="btn" data-action="drive-connect">Connect Google Drive</button>`}</div>
 <p class="small muted" style="margin:0">Recomp can only see the backup files it creates. It never reads the rest of your Drive.</p></div>`;
}
async function exportData(){
 notify('Preparing your backup…');
 const result=await saveTextFiles([{name:`recomp-backup-${today()}.json`,text:await backupText(),mime:'application/json'}]);
 if(result==='cancelled'){notify('Backup not saved.');return;}
 state.lastExportAt=new Date().toISOString();await persist();render();
 notify(result==='shared'?'Backup ready. Save it somewhere private, like Drive or Files.':'Backup downloaded. Keep it somewhere private.');
}
async function importWorkoutsFile(file){
 if(file.size>20*1024*1024)throw new Error('That file is too large to import.');
 const result=importWorkouts(await file.text(),{existing:state.workoutHistory});
 const app=result.format==='hevy'?'Hevy':'Strong';
 if(!result.workouts.length){notify(result.skipped?`Those ${app} workouts are already in Recomp.`:`No workouts found in that ${app} file.`);return;}
 const first=result.workouts[0].date,last=result.workouts[result.workouts.length-1].date;
 if(!await confirmInApp(`${result.sets} sets from ${first} to ${last}${result.skipped?`, ${result.skipped} workouts already here`:''}. They'll appear in your history, monthly recap and heatmap.`,{title:`Import ${result.workouts.length} workout${result.workouts.length===1?'':'s'} from ${app}?`,approveLabel:'Import',danger:false}))return;
 state.workoutHistory.push(...result.workouts);
 state.workoutHistory.sort((a,b)=>String(a.date).localeCompare(String(b.date))||(a.startedAt||0)-(b.startedAt||0));
 await persist();render();notify(`${result.workouts.length} ${app} workouts imported.`);
}
async function shareRecap(){
 const r=monthRecap(state.workoutHistory,recapMonth||recapKey(today()));
 const css=getComputedStyle(document.documentElement);
 const url=drawRecapCard(r,{accent:css.getPropertyValue('--accent').trim()||'#6331FB',highlight:'#88F9C0'});
 const name=`recomp-${r.key}-recap.png`,p=globalThis.Capacitor?.isNativePlatform?.()?globalThis.Capacitor.Plugins:null;
 if(p?.Filesystem?.writeFile&&p?.Share?.share){
  const file=await p.Filesystem.writeFile({path:name,data:url.split(',')[1],directory:'CACHE',recursive:true});
  try{await p.Share.share({title:`My ${r.label} in Recomp`,files:[file.uri],dialogTitle:'Share your month'});}catch(e){if(!/cancel/i.test(String(e?.message||e)))throw e;}
  return;
 }
 const blob=await (await fetch(url)).blob();
 try{const f=new File([blob],name,{type:'image/png'});if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f],title:`My ${r.label} in Recomp`});return;}}catch(e){if(e?.name==='AbortError')return;}
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();notify('Recap image saved.');
}
async function exportCsv(){
 const d=today();
 const result=await saveTextFiles([
  {name:`recomp-workouts-${d}.csv`,text:workoutsCsv(state.workoutHistory),mime:'text/csv'},
  {name:`recomp-food-${d}.csv`,text:foodCsv(state.food),mime:'text/csv'},
  {name:`recomp-weight-${d}.csv`,text:weightsCsv(state.weights),mime:'text/csv'}
 ],{title:'Recomp spreadsheets'});
 if(result!=='cancelled')notify('Workouts, food and weight exported as spreadsheets.');
}
async function importData(file){
 const backup=readBackup(await file.text());
 const summary=describeBackup(summariseBackup(backup));
 if(!await confirmInApp(`${summary} Restoring replaces everything saved on this phone now. Export a backup first if you want to keep it.`,{title:'Restore this backup?',approveLabel:'Restore backup'}))return;
 for(const x of backup.photos){const blob=await(await fetch(x.data)).blob();await putPhoto(x.id,blob);}
 if(backup.youLocal)replaceYouData(backup.youLocal);
 // Carry device settings across and treat this phone as set up, so no welcome or onboarding screens reappear.
 writePortableSettings(backup.settings);
 try{if(!localStorage.getItem(FIRST_RUN_KEY))localStorage.setItem(FIRST_RUN_KEY,'restored');}catch{}
 document.getElementById('recomp-personal-journey')?.remove();
 state={...INITIAL(),...backup.state,dirty:true};await put('state',state);
 for(const url of photoUrls.values())URL.revokeObjectURL(url);photoUrls.clear();await loadPhotoUrls();
 tab='home';state.lastTab='home';settingsPage=null;render();notify('Backup restored. Carry on where you left off.');
 return true;
}
async function pushCloud(){if(!navigator.onLine)throw new Error('An internet connection is required');const ses=await cloud.usableSession();if(!ses)throw new Error('Sign in with Google first');for(const photo of state.photos){if(photo.cloudPath)continue;const blob=await getPhoto(photo.id);if(!blob)continue;photo.cloudPath=await cloud.uploadPhoto(photo.id,blob);}const syncedAt=new Date().toISOString();await cloud.uploadSnapshot({...state,lastSync:syncedAt,dirty:false});state.lastSync=syncedAt;state.dirty=false;await put('state',state);render();notify('Private cloud backup completed');}
async function pullCloud(){if(!navigator.onLine)throw new Error('An internet connection is required');const remote=await cloud.downloadSnapshot();if(!remote){notify('No cloud backup found');return;}if(!await confirmInApp('Replace the local data on this device with your cloud backup? Unsynchronised local changes will be lost.',{title:'Replace local data?',approveLabel:'Restore cloud backup'}))return;const replacement=remote.payload;if(!replacement?.goals||!Array.isArray(replacement.photos))throw new Error('Cloud backup has unexpected data');state={...replacement,dirty:false};await put('state',state);for(const url of photoUrls.values())URL.revokeObjectURL(url);photoUrls.clear();await loadPhotoUrls();tab='home';state.lastTab='home';render();notify('Cloud backup restored');}
async function handleAction(el,event){const a=el.dataset.action;if(a==='close-modal' && el.classList.contains('modal-shade') && event.target!==el)return;
 switch(a){
 case 'confirm-accept':settleConfirmation(true);break;
 case 'confirm-cancel':settleConfirmation(false);break;
 case 'tab':setTab(el.dataset.tab);break;
 case 'settings':setTab('settings');break;
 case 'settings-home':setTab('home');break;
 case 'settings-page':settingsPage=el.dataset.page;if(['connected','permissions'].includes(settingsPage))refreshNativeStatus();if(!nativeBack)try{history.pushState({...history.state,recompSettingsPage:settingsPage},'');}catch{}window.scrollTo({top:0,behavior:'instant'});render();break;
 case 'settings-menu':if(!nativeBack&&history.state?.recompSettingsPage){history.back();break;}settingsPage=null;window.scrollTo({top:0,behavior:'instant'});render();break;
 case 'you-sync-steps':await syncNativeActivity();break;
 case 'you-usage-settings':await openUsageSettings();notify('Enable Usage Access for Recomp, return here, then tap Refresh usage.');break;
 case 'reminder-prompt-skip':modal=null;render();notify('You can turn on reminders later in Settings.');setTimeout(()=>maybeShowDailyTaskPrompt(),400);break;
 case 'reminders-exact':await openExactAlarmSettings();exactAlarm=await exactAlarmStatus();render();break;
 case 'you-cal-prev':youMonth=shiftMonth(youMonth||monthKey(today()),-1);render();break;
 case 'you-cal-next':{const next=shiftMonth(youMonth||monthKey(today()),1);if(next<=monthKey(today())){youMonth=next;render();}break;}
 case 'you-cal-day':{const d=el.dataset.date;if(d&&d<=today()){youSelected=d;youDayOpen=true;render();document.getElementById('you-day-title')?.closest('.you-card')?.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'nearest'});}break;}
 case 'you-day-close':youDayOpen=false;render();break;
 case 'you-day-step':{const d=new Date((youSelected||today())+'T12:00:00');d.setDate(d.getDate()+Number(el.dataset.dir||0));const next=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(next<=today()){youSelected=next;youMonth=monthKey(next);render();}break;}
 case 'you-refresh-device':{const day=await readAndroidWellbeingDay(today());rememberDeviceDay(day);render();notify('Device wellbeing refreshed, stored only on this phone.');break;}
 case 'you-clear-device':if(await sureInApp(el,'Erase Recomp\'s saved device-usage totals on this phone?')){clearDeviceDays();render();notify('Local usage history cleared.');}break;
 case 'you-remove-habit':if(await sureInApp(el,'Remove this habit from your You dashboard?')){removeYouHabit(el.dataset.id);render();}break;
 case 'switch-fitness-mode':{
  const next=state.fitnessMode==='basic'?'advanced':'basic';
  if(!await confirmInApp('Switch to '+(next==='basic'?'Basic (ready-made workout programmes)':'Advanced (personal planning tools)')+'? Your saved workouts and history will not be deleted.',{title:'Switch fitness mode?',approveLabel:'Switch mode',danger:false}))break;
  await setFitnessMode(next);break;
 }
 case 'fitness-profile':launchPersonalJourney();break;
 case 'basic-profile':maybeShowBasicOnboarding(true);break;
 case 'copy-personal-prompt':modal={type:'personal-prompt'};render();break;
 case 'personal-prompt-copy':{
  if(!state.fitnessProfile)throw Error('Complete your fitness profile first.');
  const prompt=buildPersonalPlanningPrompt(state.fitnessProfile,{measurements:state.measurements?.at(-1)||null});
  if(navigator.clipboard?.writeText){
   try{await navigator.clipboard.writeText(prompt);notify('Personal GPT prompt copied. Review before sharing it.');break;}catch{}
  }
  modal={type:'personal-prompt'};render();
  const input=document.getElementById('personal-prompt-text');input?.focus();input?.select();
  notify('Copy the selected prompt from the text box.');break;
 }
 case 'personal-plan-upload':personalImportReview=null;modal={type:'personal-plan-import'};render();break;
 case 'log-personal-meal':{
  const index=Number(el.dataset.index),meal=state.personalMeals?.[index];
  if(!meal||!Number.isInteger(index))throw Error('This suggestion is unavailable.');
  if(!await confirmInApp('Log “'+meal.name+'” ('+meal.grams+' g, approximately '+meal.calories+' kcal) to today’s diary? Check your actual portion first.',{title:'Log estimated meal?',approveLabel:'Log meal',danger:false}))break;
  state.food.push({id:uid(),date:today(),...structuredClone(meal),foodSource:'user-reviewed-personal-plan'});
  await commit();notify('Estimated meal added to today’s diary.');break;
 }
 case 'personal-plan-apply':{
  if(!personalImportReview)throw Error('Select and review a JSON plan first.');
  if(state.session)throw Error('Finish or discard your active workout before importing a routine.');
  const p=personalImportReview;
  if(!await confirmInApp('Import '+p.workouts.length+' workouts and '+p.meals.length+' meal suggestions?'+(state.fitnessMode==='basic'?' Recomp will also switch you to Advanced mode, where imported plans live.':'')+' Previously imported personal plans and daily targets will be replaced. Existing food logs, workout history and other plans stay intact.',{title:'Import your personal plan?',approveLabel:'Apply plan',danger:false}))break;
  const old={goals:state.goals,templates:state.templates,meals:state.personalMeals,active:state.personalPlanActive,title:state.personalPlanTitle,mode:state.fitnessMode,pending:state.basicOnboardingPending};
  // Imported plans are shown in Advanced mode, so importing from Basic switches over.
  if(state.fitnessMode==='basic'){state.fitnessMode='advanced';state.basicOnboardingPending=false;}
  const id=uid();
  state.templates=state.templates.filter(t=>!t.personalImported).concat(p.workouts.map((w,i)=>({...structuredClone(w),id:'personal-'+id+'-'+(i+1),personalImported:true})));
  state.goals={...state.goals,...p.goals};
  state.personalMeals=structuredClone(p.meals);state.personalPlanActive=true;state.personalPlanTitle=p.title;
  try{await commit();}
  catch(err){state.goals=old.goals;state.templates=old.templates;state.personalMeals=old.meals;state.personalPlanActive=old.active;state.personalPlanTitle=old.title;state.fitnessMode=old.mode;state.basicOnboardingPending=old.pending;render();throw err;}
  tab='workouts';state.lastTab='workouts';settingsPage=null;lastMotionPage=null;personalImportReview=null;modal=null;render();notify('Your AI plan is ready: '+p.workouts.length+' new workouts.');break;
 }
 case 'online-catalogue-refresh':void updatePublishedCatalogue({showFeedback:true});break;
 case 'online-workout-import':{
  const plan=onlineCatalog.workouts.find(p=>p.id===el.dataset.id);
  if(!plan)throw Error('This online workout is unavailable. Refresh the catalogue.');
  const existing=publishedWorkoutEntry(plan);
  if(existing){
   if(state.session?.templateId===existing.id)throw Error('Finish or discard your active workout before updating this plan.');
   if(!publishedWorkoutChanged(plan,existing)){notify('This workout is already up to date.');break;}
   const approved=await confirmInApp('Replace the exercises in your existing plan “'+plan.name+'” with the Cloudflare version? Personal changes to this plan will be overwritten. Completed workout history and all other plans remain unchanged.',{title:'Update my workout plan?',approveLabel:'Update this plan',danger:false});
   if(!approved)break;
   state.templates=state.templates.map(t=>t.id===existing.id?{
    ...t,name:plan.name,subtitle:plan.subtitle,items:structuredClone(plan.items),onlineSourceId:plan.id
   }:t);
   await commit();notify('Workout plan updated. Completed sessions preserved.');
  }else{
   const approved=await confirmInApp('Add the published workout “'+plan.name+'” to your private workout plans?',{title:'Add online workout?',approveLabel:'Add plan',danger:false});
   if(!approved)break;
   state.templates.push({...structuredClone(plan),onlineSourceId:plan.id});
   await commit();notify('Cloudflare workout plan added to your library.');
  }
  break;
 }
 case 'toggle-theme':{
  state.preferences??={haptics:true,waterSound:true};
  state.preferences.themeMode=effectiveTheme()==='dark'?'light':'dark';
  applyTheme();haptic('tap');render();await persist();break;
 }
 case 'add-water':modal={type:'water'};render();break;
 case 'metric-water':case 'water-plus':await addQuickWater(n(state.waterDefault,250)||250);break;
 case 'water-minus':await removeRecentWater();break;
 case 'undo-water':await undoCelebrationWater();break;
 case 'water-config':modal={type:'water-config'};render();break;
 case 'test-haptics':{const accepted=haptic('test',true);notify(accepted?'Vibration requested. If you felt nothing, check Android vibration settings and battery saver.':'Vibration not available in this browser or device.');break;}
 case 'test-water-sound':playWaterSound(true);notify('Water sound test. Check your media volume if it is silent.');break;
 case 'show-weight':{const e=state.session?.exercises?.[Number(el.dataset.ex)];if(!e)break;e.showWeight=true;await persist();render();requestAnimationFrame(()=>document.querySelector(`input[data-setfield="kg"][data-ex="${Number(el.dataset.ex)}"]`)?.focus());break;}
 case 'preview-rest-sound':{const id=validRestSound(el.dataset.sound);playRestSound(id);break;}
 case 'test-app-sound':playUiSound('success',true);notify('App sound test. Check your media volume if it is silent.');break;
 case 'refresh-steps':{if(stepRefresh)break;if(nativeHealthAvailable()){stepRefresh=true;try{await syncNativeActivity();}finally{stepRefresh=false;}}else{stepRefreshInfo=true;render();notify('Health Connect is only available through the native Android app. Manual tracking still works.');}break;}
 case 'metric-active':modal={type:'activity'};render();notify('Come on, burn it. Log your move!');break;
 case 'quick-water':await addQuickWater(n(el.dataset.amount));break;
 case 'open-meal-guide':mealGuideActionsId=null;modal={type:'meal-guide'};render();break;
 case 'add-guide-item':mealGuideActionsId=null;modal={type:'meal-guide-item',id:null,returnTo:modal?.type==='meal-guide'?'meal-guide':null};render();break;
 case 'edit-guide-item':{
  const item=mealGuideItems().find(x=>x.id===el.dataset.id);
  if(item){mealGuideActionsId=null;modal={type:'meal-guide-item',id:item.id,returnTo:modal?.type==='meal-guide'?'meal-guide':null};render();}break;
 }
 case 'delete-guide-item':{
  const item=mealGuideItems().find(x=>x.id===el.dataset.id);
  if(item&&await confirmInApp(`Delete “${item.label}” from your meal guide? This won't change your food diary.`)){
   mealGuideActionsId=null;state.mealGuideItems=mealGuideItems().filter(x=>x.id!==item.id);await commit();haptic('check');notify('Guide entry deleted');
  }break;
 }
 case 'toggle-food-menu':launchNutrition('home');haptic('tap');break;
 case 'fan-toggle':fanOpen=!fanOpen;if(fanOpen&&tab==='nutrition')foodMeal=mealForHour();render();haptic('tap');break;
 case 'fan-meal':{const meals=['Breakfast','Lunch','Dinner','Snack'];foodMeal=meals[(meals.indexOf(foodMeal)+1)%meals.length];render();break;}
 case 'quick-food':fanOpen=false;render();launchNutrition(el.dataset.mode,foodMeal);break;
 case 'quick-recent':fanOpen=false;nutritionPanel='favourites';state.lastNutritionPanel='favourites';render();document.querySelector('.tab-row')?.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'});break;
 case 'food-search':launchNutrition('search',el.dataset.meal);break;
 case 'food-photo':launchNutrition('photo',el.dataset.meal);break;
 case 'food-barcode':launchNutrition('barcode',el.dataset.meal);break;
 case 'barcode-camera':await startBarcodeCamera();break;
 case 'photo-food-add':{
  const item=findFood(el.dataset.id);if(!item)throw new Error('Food not found');
  if(photoMealItems.length>=12)throw new Error('Maximum 12 foods in one meal');
  photoMealItems.push({id:uid(),foodId:item.id,grams:item.defaultGrams});
  render();break;
 }
 case 'photo-food-remove':photoMealItems=photoMealItems.filter(x=>x.id!==el.dataset.id);render();break;
 case 'food-pick':{
  const food=findFood(el.dataset.id);if(!food)throw new Error('Food unavailable');
  const meal=modal?.meal||foodMeal,query=modal?.query||'';
  modal={type:'food-portion',foodId:food.id,meal,grams:food.defaultGrams,query};render();break;
 }
 case 'food-back':{const meal=modal?.meal||foodMeal,query=modal?.query||'';modal={type:'food-search',meal,query};render();break;}
 case 'manual-food':{const meal=modal?.meal||foodMeal;await leaveFoodModal();modal={type:'food',meal};render();break;}
 case 'add-food':launchNutrition('search',el.dataset.meal);break;
  case 'open-meal-planner':openMealPlanner({state,save:commit,log:async entries=>{state.food.push(...entries);await commit();},notify});break;
 case 'add-weight':fanOpen=false;modal={type:'weight'};render();break;
 case 'add-measurement':fanOpen=false;modal={type:'measure-wizard',i:0,values:{},date:today()};render();focusMeasureInput();break;
 case 'mw-go':captureMeasureInput();modal.i=Math.max(0,Math.min(MEASURES.length-1,Number(el.dataset.step)||0));render();focusMeasureInput();break;
 case 'mw-step':{captureMeasureInput();const next=modal.i+Number(el.dataset.dir||1);if(next>=0&&next<MEASURES.length){modal.i=next;render();focusMeasureInput();}break;}
 case 'mw-unit':{captureMeasureInput();const to=el.dataset.unit==='cm'?'cm':'in',from=measureUnit();if(to!==from){for(const k of Object.keys(modal.values)){const v=Number(modal.values[k]);if(String(modal.values[k]).trim()!==''&&Number.isFinite(v))modal.values[k]=String(Math.round((to==='cm'?v*2.54:v/2.54)*10)/10);}state.preferences.measureUnit=to;}render();focusMeasureInput();break;}
 case 'mw-save':{captureMeasureInput();const entry=measurementFromWizard(modal.values,measureUnit(),{id:uid(),date:modal.date||today()});if(!entry){notify('Enter at least one measurement first.');break;}state.measurements.push(entry);const count=MEASURES.filter(m=>entry[m.key]!=='').length;modal=null;bodyPanel='measurements';state.lastBodyPanel='measurements';if(!state.lastMeasurePart||state.lastMeasurePart==='weight'||entry[state.lastMeasurePart]==='')state.lastMeasurePart=MEASURES.find(m=>entry[m.key]!=='').key;await commit();haptic('success');notify(count+' measurement'+(count===1?'':'s')+' saved.');break;}
 case 'body-part':state.lastMeasurePart=el.dataset.part;render();put('state',state).catch(console.error);break;
 case 'measure-unit':state.preferences.measureUnit=el.dataset.unit==='cm'?'cm':'in';render();put('state',state).catch(console.error);break;
 case 'clear-measure-value':{const m=state.measurements.find(x=>x.id===el.dataset.id),k=el.dataset.key;if(m&&MEASURES.some(x=>x.key===k)&&await confirmInApp('Delete this measurement? Other measurements from that day stay.',{title:'Delete measurement?',approveLabel:'Delete'})){m[k]='';await commit();}break;}
 case 'photo-pick':{const d=el.dataset.date;photoPicked=photoPicked.includes(d)?photoPicked.filter(x=>x!==d):[...photoPicked.slice(-1),d];photoShowMeasures=false;render();break;}
 case 'photo-clear':photoPicked=[];photoComparing=false;photoShowMeasures=false;render();break;
 case 'photo-compare':if(photoPicked.length===2){photoComparing=true;photoShowMeasures=false;window.scrollTo({top:0,behavior:'instant'});render();loadPhotoUrls().then(()=>{if(tab==='body'&&photoComparing)render();}).catch(console.warn);}break;
 case 'photo-compare-close':photoComparing=false;window.scrollTo({top:0,behavior:'instant'});render();break;
 case 'photo-angle':if(PHOTO_ANGLES.includes(el.dataset.angle)){photoAngle=el.dataset.angle;render();}break;
 case 'photo-measures':photoShowMeasures=!photoShowMeasures;render();break;
 case 'add-photo':fanOpen=false;modal={type:'photo'};render();break;
 case 'open-photo-guide':guideDate=today();guideView='Front';modal={type:'photo-guide'};render();await startGuideCamera();break;
 case 'photo-upload-mode':await stopGuideCamera();modal={type:'photo'};render();break;
 case 'take-guided-photo':try{await captureGuidePhoto();}catch(err){notify(err.message);}break;
 case 'activity':modal={type:'activity'};render();break;
 case 'plan-today':maybeShowDailyTaskPrompt(true);break;
  case 'add-task':modal={type:'task'};render();break;
 case 'edit-task':{const t=todaysTasks().find(t=>t.id===el.dataset.id);if(t){taskActionsId=null;modal={type:'edit-task',id:t.id};render();}break;}
 case 'delete-task':{const t=todaysTasks().find(t=>t.id===el.dataset.id);if(t&&await sureInApp(el,`Remove “${t.label}” from your daily tasks?`)){taskActionsId=null;if(t.date)state.dailyTasks=state.dailyTasks.filter(x=>x.id!==t.id);else state.tasks=state.tasks.filter(x=>x.id!==t.id);await commit();}break;}
 case 'close-modal':if(modal?.type==='meal-guide-item'&&modal.returnTo==='meal-guide'){modal={type:'meal-guide'};render();break;}if(modal?.type==='video'&&modal.templateId){modal={type:modal.returnTo==='video-library'?'video-library':'edit-template',id:modal.templateId};render();break;}if(modal?.type==='photo-guide')await stopGuideCamera();await leaveFoodModal();modal=null;render();break;
 case 'nutrition-panel':nutritionPanel=el.dataset.panel;state.lastNutritionPanel=nutritionPanel;render();put('state',state).catch(console.error);break;
 case 'body-panel':bodyPanel=el.dataset.panel==='photos'?'photos':'measurements';state.lastBodyPanel=bodyPanel;photoComparing=false;render();if(bodyPanel==='photos')loadPhotoUrls().then(()=>{if(tab==='body'&&bodyPanel==='photos')render();}).catch(console.warn);put('state',state).catch(console.error);break;
 case 'swipe-delete-food':{const gone=state.food.find(f=>f.id===el.dataset.id);if(!gone)break;state.food=state.food.filter(f=>f.id!==gone.id);await commit();notify(`${gone.name} removed`,{undo:async()=>{state.food.push(gone);await commit();}});break;}
 case 'delete-food':if(await sureInApp(el,'Delete this food entry?')){state.food=state.food.filter(f=>f.id!==el.dataset.id);await commit();}break;
 case 'delete-weight':if(await sureInApp(el,'Delete this weight entry?')){state.weights=state.weights.filter(f=>f.id!==el.dataset.id);await commit();}break;
 case 'delete-photo':if(await sureInApp(el,'Delete this progress photograph from the device? A cloud copy, if already backed up, may remain until you delete it from cloud storage.')){let id=el.dataset.id;state.photos=state.photos.filter(f=>f.id!==id);await deletePhoto(id);const url=photoUrls.get(id);if(url)URL.revokeObjectURL(url);photoUrls.delete(id);await commit();}break;
 case 'food-same-yesterday':{const meal=el.dataset.meal,rows=sameAsYesterday(state.food,meal,today());if(!rows.length)break;state.food.push(...rows.map(r=>({...copyEntry(r,{date:today(),meal}),id:uid()})));await commit();haptic('tap');notify(`${meal} copied from yesterday.`);break;}
 case 'food-save-meal':{const meal=el.dataset.meal,rows=daily(state.food).filter(x=>x.meal===meal);if(!rows.length)break;const saved=makeSavedMeal(rows,{id:uid(),name:rows.length===1?rows[0].name:`${meal}: ${rows.map(r=>r.name).slice(0,2).join(' + ')}${rows.length>2?` + ${rows.length-2} more`:''}`});state.savedMeals=[saved,...(state.savedMeals||[]).filter(m=>m.name!==saved.name)].slice(0,30);await commit();haptic('tap');notify('Saved to Your meals. Log it again from Quick add or food search.');break;}
 case 'log-saved-meal':{const m=(state.savedMeals||[]).find(x=>x.id===el.dataset.id);if(!m)break;state.food.push(...m.items.map(r=>({...copyEntry(r,{date:today(),meal:mealForHour()}),id:uid()})));await commit();haptic('tap');notify(`${m.name} logged.`);break;}
 case 'delete-saved-meal':state.savedMeals=(state.savedMeals||[]).filter(m=>m.id!==el.dataset.id);await commit();notify('Saved meal removed.');break;
 case 'repeat-food':{let x=state.food.find(x=>x.id===el.dataset.id);if(x){state.food.push({...x,id:uid(),date:today()});await commit();notify('Added to today’s food diary');}break;}
 case 'begin-template':beginWorkout(el.dataset.id);break;
 case 'plan-expand':planExpandedId=String(planExpandedId)===String(el.dataset.id)?null:el.dataset.id;haptic('tap');render();break;
 case 'plan-filter':planFilter=el.dataset.filter||'all';planExpandedId=null;render();break;
 case 'create-template':modal={type:'new-template'};render();break;
 case 'toggle-history':historyPanel=(historyPanel===(tab==='nutrition'?'food':'workouts'))?null:(tab==='nutrition'?'food':'workouts');window.scrollTo({top:0,behavior:'instant'});render();break;
 case 'history-close':historyPanel=null;window.scrollTo({top:0,behavior:'instant'});render();break;
 case 'view-workout-history':modal=null;historyPanel='workouts';window.scrollTo({top:0,behavior:'instant'});render();break;
  case 'browse-template-videos':if(templateById(el.dataset.id)){modal={type:'video-library',id:el.dataset.id};render();}break;
 case 'edit-template':planActionsId=null;modal={type:'edit-template',id:el.dataset.id};render();break;
 case 'rename-template':modal={type:'rename-template',id:el.dataset.id};render();break;
 case 'delete-template':{const t=templateById(el.dataset.id);if(t&&await sureInApp(el,`Delete plan “${t.name}” and its exercise list? Saved sessions won't change.`)){state.templates=state.templates.filter(x=>x.id!==t.id);modal=null;await commit();notify('Plan deleted. History is intact.');}break;}
 case 'add-custom-giant-set':if(templateById(el.dataset.id)){modal={type:'custom-giant-set',id:el.dataset.id,groupId:null};render();}break;
 case 'edit-custom-giant-set':if(templateById(el.dataset.id)){modal={type:'custom-giant-set',id:el.dataset.id,groupId:el.dataset.group};render();}break;
 case 'remove-custom-giant-set':{
  const t=templateById(el.dataset.id),group=el.dataset.group;
  if(t&&listCustomGiantSets(t).some(g=>g.id===group)&&await confirmInApp(
   'Remove giant set '+group+'? Its exercises, sets and weights remain in the plan, but are no longer grouped.',
   {title:'Remove giant set?',approveLabel:'Remove grouping'})){
   const updated=removeCustomGiantSet(t,group);
   state.templates=state.templates.map(plan=>plan===t?updated:plan);
   modal={type:'edit-template',id:updated.id};await persist();render();haptic('check');
  }
  break;
 }
 case 'add-template-exercise':modal={type:'template-exercise',id:el.dataset.id,index:null};render();break;
 case 'edit-template-exercise':modal={type:'template-exercise',id:el.dataset.id,index:Number(el.dataset.index)};render();break;
 case 'delete-template-exercise':{const t=templateById(el.dataset.id),idx=Number(el.dataset.index),item=t?.items?.[idx];if(item&&await sureInApp(el,`Remove “${item[1]}” from ${t.name}? Existing sessions won't change.`)){
    const group=item[12];
    t.items.splice(idx,1);
    // A giant set needs at least two exercises. Keep the remaining exercise
    // but automatically remove a user-created grouping reduced to one member.
    if(group&&listCustomGiantSets(t).some(g=>g.id===group&&g.items.length<2)){
      const updated=removeCustomGiantSet(t,group);
      state.templates=state.templates.map(plan=>plan===t?updated:plan);
    }
    await persist();modal={type:'edit-template',id:t.id};render();haptic('check');
   }break;}
 case 'keep-workout':modal=null;render();break;
 case 'switch-save':await switchWorkoutTo(el.dataset.id,true);break;
 case 'switch-discard':if(await confirmInApp(`Discard the unfinished ${state.session?.name} workout? Completed sets will be lost.`))await switchWorkoutTo(el.dataset.id,false);break;
 case 'start-workout':setTab('workouts');break;
 case 'resume-workout':if(state.session){resumeWorkout();}break;
 case 'open-muscle-focus':musclePage=true;window.scrollTo({top:0,behavior:'instant'});render();break;
 case 'close-muscle-focus':musclePage=false;window.scrollTo({top:0,behavior:'instant'});render();break;
 case 'minimise-workout':musclePage=false;pageTrail.clear();if(state.session){motionChange(()=>{state.session.minimized=true;tab='home';state.lastTab='home';restSheet=false;render();},'minimize');haptic('tap');await persist();}break;
 case 'stop-workout':if(state.session){restSheet=false;modal={type:'stop-workout'};render();haptic('tap');}break;
 case 'stop-save':modal=null;render();await finishWorkout({confirmed:true});break;
 case 'stop-discard':if(state.session){modal=null;musclePage=false;state.session=null;restSheet=false;await commit();haptic('check');notify('Workout discarded.');}break;
 case 'discard-workout':if(await confirmInApp('Discard this unfinished workout? Completed sets will not be added to history.',{title:'Discard workout?',approveLabel:'Discard workout'})){state.session=null;restSheet=false;await commit();}break;
 case 'warmup-show-video':{
  const player=document.getElementById('recomp-warmup-player');
  if(!player)break;
  const showing=player.hidden;
  if(showing){
   const frame=document.createElement('iframe');
   frame.title='Rowan Row full-body warm-up video';
   frame.loading='lazy';
   frame.allow='accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
   frame.allowFullscreen=true;
   frame.referrerPolicy='strict-origin-when-cross-origin';
   frame.src='https://www.youtube-nocookie.com/embed/'+WARMUP_VIDEO_ID+'?autoplay=1&playsinline=1&rel=0';
   player.replaceChildren(frame);player.hidden=false;
  }else{player.replaceChildren();player.hidden=true;}
  el.textContent=showing?'Close warm-up video':'▶ Play the warm-up video';
  el.setAttribute('aria-expanded',String(showing));
  break;
 }
 case 'warmup-finish':
 case 'warmup-skip':
 case 'warmup-reset':{
  if(!state.session)break;
  state.session.warmupStatus=a==='warmup-finish'?'done':a==='warmup-skip'?'skipped':'pending';
  await commit();
  haptic(a==='warmup-finish'?'success':'tap');
  break;
 }
 case 'giant-view':{
  const s=state.session;if(!s)break;
  s.giantView=el.dataset.mode==='detailed'?'detailed':'rounds';
  if(s.giantView==='rounds'&&!s.giantCursor)s.giantCursor=pickGiantCursor(s,getGiantGroups(s));
  render();await persist();break;
 }
 case 'giant-start-group':{const s=state.session;if(!s)break;s.groupBreak=null;s.rest=null;restSheet=false;haptic('tap');await persist();render();setTimeout(()=>(document.querySelector('.wk-now')||document.querySelector('.workout-card.is-open')||document.body).scrollIntoView({behavior:'smooth',block:'start'}),60);break;}
 case 'giant-group':{
  const s=state.session,group=getGiantGroups(s).find(g=>g.id===el.dataset.group);if(!s||!group)break;
  let chosen=null;
  for(let round=0;round<group.rounds&&!chosen;round++)
   for(const item of group.items)if(!item.exercise.sets[round].done){chosen={group:group.id,round,index:item.index};break;}
  s.giantCursor=chosen||{group:group.id,round:group.rounds-1,index:group.items[0].index};
  s.activeIndex=s.giantCursor.index;render();await persist();break;
 }
 case 'giant-round':{
  const s=state.session;if(!s)break;
  const groups=getGiantGroups(s),cursor=pickGiantCursor(s,groups),group=groups.find(g=>g.id===cursor.group);if(!group)break;
  const round=Number(el.dataset.round);if(!Number.isInteger(round)||round<0||round>=group.rounds)break;
  const item=group.items.find(it=>!it.exercise.sets[round].done)||group.items[0];
  s.giantCursor={group:group.id,round,index:item.index};s.activeIndex=item.index;render();await persist();break;
 }
 case 'giant-exercise':{
  const s=state.session,groups=getGiantGroups(s);if(!s||!groups.length)break;
  const cursor=pickGiantCursor(s,groups),group=groups.find(g=>g.id===cursor.group);
  const index=Number(el.dataset.ex);if(!group?.items.some(item=>item.index===index))break;
  s.giantCursor={group:group.id,round:cursor.round,index};s.activeIndex=index;render();await persist();break;
 }
 case 'expand-exercise':{const wasOpen=exerciseOpen;exerciseOpen=Number(el.dataset.index);if(state.session)state.session.activeIndex=exerciseOpen;await put('state',state);render();if(wasOpen!==exerciseOpen)runMotion('playExerciseOpen',document.querySelector(`[data-ex-card="${exerciseOpen}"]`));break;}
 case 'tick-set':if(state.session?.hold&&state.session.hold.ex===Number(el.dataset.ex))state.session.hold=null;tickSet(Number(el.dataset.ex),Number(el.dataset.set));break;
 case 'hold-start':{const s=state.session;if(!s)break;const ex=Number(el.dataset.ex),set=Number(el.dataset.set),e=s.exercises[ex];const seconds=holdSecondsFor(e,e?.sets?.[set]);if(!seconds)break;
  s.hold={ex,set,totalSeconds:seconds,endsAt:Date.now()+seconds*1000,remainingMs:seconds*1000,paused:false};s.rest=null;restSheet=false;haptic('tap');
  if(!restAlertsPrepared){restAlertsPrepared=true;void prepareRestAlerts();}render();await persist();break;}
 case 'hold-pause':{const h=state.session?.hold;if(!h)break;if(h.paused){h.endsAt=Date.now()+h.remainingMs;h.paused=false;}else{h.remainingMs=holdRemainingMs(h);h.paused=true;}render();await persist();break;}
 case 'hold-stop':if(state.session){state.session.hold=null;render();await persist();}break;
 case 'add-session-exercise':if(state.session){modal={type:'session-exercise'};render();}break;
 case 'remove-session-exercise':{
  const s=state.session,index=Number(el.dataset.index),exercise=s?.exercises?.[index];
  if(!exercise)break;
  const done=exercise.sets.filter(x=>x.done).length;
  if(!await confirmInApp(`Remove “${exercise.name}” from this session? ${done?`${done} completed set(s) from this exercise will be lost.`:'Your saved plan will be unchanged.'}`))break;
  s.exercises.splice(index,1);
  if(s.rest){if(s.rest.exerciseIndex===index){s.rest=null;restSheet=false;}else if(s.rest.exerciseIndex>index)s.rest.exerciseIndex-=1;}
  s.activeIndex=Math.max(0,Math.min(s.exercises.length-1,s.activeIndex>index?s.activeIndex-1:s.activeIndex));
  exerciseOpen=s.activeIndex;haptic('check');await commit();
  break;
 }
 case 'add-set':{let e=state.session?.exercises?.[Number(el.dataset.index)];if(e){const last=e.sets.at(-1);e.sets.push({id:uid(),kg:n(last?.kg),reps:n(last?.reps,10),done:false});await commit();}break;}
 case 'rest-setting':modal={type:'rest-setting',index:Number(el.dataset.index)};render();break;
 case 'swap-exercise':modal={type:'swap',index:Number(el.dataset.index)};render();break;
 case 'exercise-notes':modal={type:'notes',index:Number(el.dataset.index)};render();break;
 case 'exercise-video':modal={type:'video',index:Number(el.dataset.index),playing:false};render();break;
  case 'preview-template-exercise':if(templateById(el.dataset.id)?.items?.[Number(el.dataset.index)]){modal={type:'video',templateId:el.dataset.id,index:Number(el.dataset.index),returnTo:modal?.type==='video-library'?'video-library':'edit-template',playing:false};render();}break;
 case 'load-exercise-video':if(modal?.type==='video'){modal.playing=true;render();}break;
 case 'close-rest':restSheet=false;render();break;
 case 'dismiss-checkin':state.weeklyCheckinSeen=checkinKey(today());delete state.weeklyCheckinPreview;await persist();render();notify('See you next Sunday. Your week stays on the You page.');break;
 case 'apply-next-weight':{const e=state.session?.exercises?.[Number(el.dataset.index)];const sug=e&&nextWeightFor(e);if(!sug)break;
  const idx=setsToChange(e,sug);
  if(sug.kind==='more'){for(const k of idx)e.sets[k].reps=sug.reps;}else{for(const k of idx){e.sets[k].kg=sug.kg;e.sets[k].manualKg=false;}}
  await commit();haptic('tap');notify(`${idx.length} set${idx.length===1?'':'s'} set to ${sug.kind==='more'?sug.text.replace('Try ',''):+sug.kg.toFixed(2)+' kg'}.`);break;}
 case 'open-rest':if(state.session?.rest){restSheet=true;haptic('tap');render();}break;
 case 'timer-plus':case 'timer-minus':case 'timer-pause':case 'timer-skip':timerControl(a);break;
 case 'finish-workout':await finishWorkout();break;
 case 'configure-cloud':modal={type:'cloud'};render();break;
 case 'clerk-login':{
  if(clerkSignInBusy)break;
  if(!isClerkLoginAvailable()){
   clerkSignInError='Google sign-in is not configured. You can continue using Recomp without an account.';
   render();break;
  }
  clerkSignInError='';clerkSignInBusy=true;render();
  try{
   const account=await openClerkSignIn();
   if(window.Capacitor?.isNativePlatform?.()&&!account)await restoreNativeClerkAccount();
   if(window.Capacitor?.isNativePlatform?.()&&!getClerkAccount())
    throw Error('Google returned without an active Recomp account. Check Clerk Native API and the Android app package configuration.');
   if(getClerkAccount()){
    try{localStorage.setItem(FIRST_RUN_KEY,'google');}catch{}
    notify('Signed in with Google. Your fitness records remain on this device.');
   }
  }catch(error){
   clerkSignInError=String(error?.message||'Google sign-in could not complete. Please try again.').slice(0,380);
   console.warn('Clerk sign-in was not completed:',clerkSignInError);
  }finally{clerkSignInBusy=false;if(tab==='settings')render();}
  break;
 }
 case 'clerk-signout':{
  await clerkSignOut();clerkSignInError='';render();notify('Signed out. Your locally saved fitness records remain on this device.');break;
 }
 case 'clerk-setup':modal={type:'clerk'};render();break;
 case 'google-login':{if(window.Capacitor?.isNativePlatform?.()){notify('Native Google OAuth deep links need Android testing. Sign in through the hosted website for now.');break;}if(!cloud.getConfig()){modal={type:'cloud'};render();notify('Configure your private Supabase project before Google sign-in.');break;}await cloud.startGoogleLogin();break;}
 case 'cloud-upload':await pushCloud();break;
 case 'cloud-download':await pullCloud();break;
 case 'cloud-logout':if(await confirmInApp('Sign out of cloud backup on this device? Your offline data will remain.')){cloud.signOut();render();}break;
 case 'test-chime':await chime();notify('Chime test played, if audio is permitted');break;
 case 'notification-permission':if(typeof Notification==='undefined')notify('Notifications are not supported in this browser');else{let status=await Notification.requestPermission();notify('Notification permission: '+status);}break;
  case 'undo-finish-workout':
 case 'reopen-workout-history':await restoreFinishedSession(el.dataset.id);break;
 case 'delete-workout-history':{
  const record=state.workoutHistory.find(item=>String(item.id)===String(el.dataset.id));
  if(!record)break;
  if(!await sureInApp(el,'Permanently delete this completed workout from local History? This cannot be undone. Cloud backups, if any, are separate.',{title:'Delete saved workout?',approveLabel:'Delete workout'}))break;
  state.workoutHistory=state.workoutHistory.filter(item=>item!==record);
  await commit();notify('Workout deleted from local History.');break;
 }
 case 'reset-all-local-data':{
  // The 3-second hold replaces both warnings. Without it, ask twice as before.
  if(!wasHeld(el)&&!await confirmInApp('Erase ALL locally saved Recomp workouts, food, measurements, photos, custom plans and settings? Built-in FTS plans will still appear. Optional cloud backups will NOT be deleted.',{title:'Reset local fitness data?',approveLabel:'Review final warning'}))break;
  if(!wasHeld(el)&&!await confirmInApp('Final confirmation: permanently delete all Recomp fitness records stored on this device? Only a previously exported backup could restore them.',{title:'Delete all local fitness data?',approveLabel:'Yes, delete local data'}))break;
  await eraseLocalFitnessData();break;
 }
 case 'delete-cloud-backup':{
  if(!cloud.getSession())throw new Error('Sign in to Advanced cloud backup first');
  if(!await sureInApp(el,'Permanently delete your Supabase backup and any progress photos stored with it? Local Recomp records stay on this device. This cannot be undone.',{title:'Delete cloud backup?',approveLabel:'Delete cloud backup'}))break;
  localStorage.removeItem('recomp-auto-sync');
  const result=await cloud.deleteRemoteBackup();
  state.lastSync=null;state.dirty=false;await put('state',state);render();
  notify(result.deleted?'Cloud backup and linked photos deleted.':'No cloud backup was found.');break;
 }
case 'export-backup':await exportData();break;
 case 'help-intro-done':state.helpIntroSeen=true;modal=null;await persist();render();setTimeout(()=>maybeShowReminderPrompt(),250);break;
 case 'native-status-refresh':await refreshNativeStatus();break;
 case 'hc-connect':try{const r=await window.Capacitor?.Plugins?.RecompHealth?.connect?.();await refreshNativeStatus();if(r?.connected){notify('Health Connect connected.');await syncNativeActivity().catch(console.warn);}}catch(e){notify(e?.message||'Health Connect could not open.');}break;
 case 'hc-manage':try{await window.Capacitor?.Plugins?.RecompHealth?.openSettings?.();}catch(e){notify('Open Health Connect from your phone settings.');}break;
 case 'hc-disconnect':if(await confirmInApp('Recomp stops reading from Health Connect. Anything already synced stays in your history.',{title:'Disconnect Health Connect?',approveLabel:'Disconnect',cancelLabel:'Keep connected',danger:true})){try{await window.Capacitor?.Plugins?.RecompHealth?.disconnect?.();notify('Health Connect disconnected.');}catch(e){notify(e?.message||'Could not disconnect.');}await refreshNativeStatus();}break;
 case 'perm-ask':try{await requestPermission(el.dataset.id==='watch'?'':el.dataset.id);}catch(e){console.warn(e);}await refreshNativeStatus();break;
 case 'perm-manage':{const id=el.dataset.id,P=window.Capacitor?.Plugins||{};try{if(id==='health')await P.RecompHealth?.openSettings?.();else await P.RecompSystem?.openSettings?.({kind:['notifications','exactAlarms','usageAccess'].includes(id)?id:'app'});}catch{notify('Open Recomp in your phone settings.');}break;}
 case 'perm-setup':openPermissionSetup({onDone:()=>refreshNativeStatus()});break;
 case 'auto-backup-toggle':{const cfg=autoBackupSettings(state.autoBackup);state.autoBackup={...cfg,enabled:!cfg.enabled};await persist();render();notify(cfg.enabled?'Automatic backups off.':'Automatic backups on.');if(!cfg.enabled)runAutoBackup().catch(console.warn);break;}
 case 'drive-connect':{const drive=nativeDrive();if(!drive){notify('Google Drive backups work in the Android app.');break;}try{notify('Opening Google…');await drive.connect();state.driveBackup={connected:true,at:new Date().toISOString()};state.driveBackupError=null;await persist();render();notify('Google Drive connected. Backing up now…');await runAutoBackup({manual:true});}catch(e){state.driveBackupError=String(e?.message||e).slice(0,200);await persist();render();notify(state.driveBackupError);}break;}
 case 'drive-disconnect':if(await confirmInApp('New backups stop going to Google Drive. Files already in your Recomp backups folder stay there.',{title:'Disconnect Google Drive?',approveLabel:'Disconnect',cancelLabel:'Keep',danger:true})){try{await nativeDrive()?.disconnect?.();}catch{}state.driveBackup={connected:false};state.driveBackupError=null;await persist();render();notify('Google Drive disconnected.');}break;
 case 'auto-backup-now':await runAutoBackup({manual:true});break;
 case 'backup-nudge-dismiss':state.backupNudgeDismissed=today();await persist();render();break;
 case 'export-csv':await exportCsv();break;
 case 'import-backup':$('#import-file')?.click();break;
 case 'import-workouts':$('#import-workouts-file')?.click();break;
 case 'home-customise':homeEditing=!homeEditing;render();if(homeEditing)document.querySelector('.home-layout-editor')?.scrollIntoView({block:'start',behavior:'smooth'});break;
 case 'home-widget-move':state.preferences=state.preferences||{};state.preferences.homeLayout=moveHomeWidget(state.preferences.homeLayout,el.dataset.widget,Number(el.dataset.delta)||0);await persist();render();break;
 case 'home-widget-toggle':state.preferences=state.preferences||{};state.preferences.homeLayout=toggleHomeWidget(state.preferences.homeLayout,el.dataset.widget);await persist();render();break;
 case 'home-widget-reset':if(state.preferences)delete state.preferences.homeLayout;await persist();render();notify('Home reset.');break;
 case 'sleep-log':modal={type:'sleep-log'};render();break;
 case 'open-steps':modal={type:'steps'};render();if(nativeHealthAvailable()&&!stepRefresh){stepRefresh=true;syncNativeActivity().catch(console.warn).finally(()=>{stepRefresh=false;if(modal?.type==='steps')render();});}break;
 case 'you-customise':youEditing=!youEditing;render();if(youEditing)document.querySelector('.you-layout-editor')?.scrollIntoView({block:'start',behavior:'smooth'});break;
 case 'you-widget-move':state.preferences=state.preferences||{};state.preferences.youLayout=moveYouWidget(state.preferences.youLayout,el.dataset.widget,Number(el.dataset.delta)||0);await persist();render();break;
 case 'you-widget-toggle':state.preferences=state.preferences||{};state.preferences.youLayout=toggleYouWidget(state.preferences.youLayout,el.dataset.widget);await persist();render();break;
 case 'you-widget-reset':if(state.preferences)delete state.preferences.youLayout;await persist();render();notify('You page reset.');break;
 case 'recap-month':{const now=recapKey(today());const next=shiftMonthKey(recapMonth||now,Number(el.dataset.delta)||0);recapMonth=next>now?now:next;render();break;}
 case 'share-recap':await shareRecap();break;
 case 'set-place':ensurePlaces();state.activePlace=el.dataset.place;await persist();render();notify(`Training at ${currentPlace()?.name||'this place'}.`);break;
 case 'delete-place':{ensurePlaces();if(state.places.length<2)break;const p=state.places.find(x=>x.id===el.dataset.place);if(!p||!await sureInApp(el,`Remove ${p.name}?`))break;state.places=state.places.filter(x=>x!==p);ensurePlaces();await persist();render();break;}
 }
}
async function onSubmit(form){let data=new FormData(form),id=form.id;
 if(id==='form-reminder-prompt'){
  const d=state.reminders||cleanReminders();
  state.reminders=cleanReminders({...d,water:{...d.water,enabled:data.get('water')==='on'},meals:{...d.meals,enabled:data.get('meals')==='on'},workout:{...d.workout,enabled:data.get('workout')==='on',days:trainingDaysForReminders()}});
  modal=null;state.dirty=true;await persist();render();
  try{
   const result=await applyReminders(state.reminders);
   if(!result.native&&'Notification' in window&&Notification.permission==='default')await Notification.requestPermission().catch(()=>{});
   if(nativeRemindersAvailable())exactAlarm=await exactAlarmStatus();
   notify(result.native?(result.scheduled?'Reminders are on.':'No reminders chosen.'):'Reminders saved. They show while Recomp is open.');
  }catch(error){notify(error?.message||'Notifications are off. Allow them in Android settings.');}
  setTimeout(()=>maybeShowDailyTaskPrompt(),400);
  return;
 }
 if(id==='form-reminders'){
  state.reminders=readReminderForm(form);state.dirty=true;await persist();
  const result=await applyReminders(state.reminders);
  if(nativeRemindersAvailable())exactAlarm=await exactAlarmStatus();
  render();
  notify(result.native?(result.scheduled?`Reminders saved. ${result.scheduled} set on this phone.`:'Reminders turned off.'):'Reminders saved. They show while Recomp is open.');
  if(!result.native&&state.reminders&&'Notification' in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{});
  return;
 }
 if(id==='you-day-note-form'){await saveDayNote(form.dataset.date,{text:data.get('note'),mood:data.get('mood')});noteSavedFor=form.dataset.date;render();notify('Note saved for this day.');return;}
 if(id==='place-add-form'){ensurePlaces();const name=String(data.get('place')||'').trim().slice(0,30);if(!name)return;const id2='place-'+Date.now().toString(36);state.places.push({id:id2,name,kit:[]});await persist();render();notify(`${name} added. Tick the kit it has.`);return;}
 if(id==='you-add-habit-form'){addYouHabit(data.get('habit'));render();notify('Wellbeing habit added.');return;}

 if(id==='form-water'){let amount=n(data.get('amount'));if(amount<=0||amount>15000)throw new Error('Enter a water amount between 1 and 15,000 ml');state.water.push({id:uid(),date:data.get('date'),ml:amount});notify(`Added ${amount} ml`);}
 else if(id==='form-meal-guide-item'){
  const label=String(data.get('label')||'').trim().slice(0,50),description=String(data.get('description')||'').trim().slice(0,350),group=String(data.get('group')||'');
  if(!label||!description||!['Breakfast','Lunch & Dinner'].includes(group))throw new Error('Enter a title, portion guide and valid meal');
  const item=mealGuideItems().find(x=>x.id===modal?.id);
  if(modal?.id&&!item)throw new Error('This guide entry no longer exists');
  if(item){item.label=label;item.description=description;item.group=group;}
  else state.mealGuideItems.push({id:uid(),group,label,description});
  mealGuideActionsId=null;haptic('success');notify(item?'Guide entry updated':'Added to meal guide');
  if(modal?.returnTo==='meal-guide'){modal={type:'meal-guide'};await commit();return;}
 }
 else if(id==='form-barcode-lookup'){
  await resolveBarcode(String(data.get('barcode')||''));return;
 }
 else if(id==='form-barcode-food'){
  const item=modal?.product,grams=Number(data.get('grams')),meal=String(data.get('meal')||''),date=String(data.get('date')||'');
  if(!item||!Number.isFinite(grams)||grams<1||grams>5000)throw new Error('Enter a valid portion');
  if(!MEALS.includes(meal)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||Number.isNaN(Date.parse(date)))throw new Error('Choose a meal and valid date');
  const totals=barcodeNutrients(item,grams);
  for(const field of form.querySelectorAll('.barcode-missing-field')){
   const value=Number(field.value);if(field.value===''||!Number.isFinite(value)||value<0||value>5000)throw new Error('Enter each missing nutritional value from the label');
   totals[field.dataset.nutrient]=value;
  }
  if(Object.values(totals).some(v=>v==null))throw new Error('Please enter missing nutritional values');
  state.food.push({id:uid(),date,name:item.name,meal,grams,foodSource:'openfoodfacts',barcode:item.code,...totals});
  foodMeal=meal;notify('Added '+item.name+' · '+grams+' g');
 }
 else if(id==='form-photo-meal'){
  if(!photoMealItems.length)throw new Error('Choose at least one food');
  const meal=String(data.get('meal')||''),date=String(data.get('date')||'');
  if(!MEALS.includes(meal)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(date)||Number.isNaN(Date.parse(date)))throw new Error('Choose a valid date and meal');
  const batch=uid(),entries=[];
  for(const line of photoMealItems){
   const food=findFood(line.foodId),grams=Number(data.get('grams-'+line.id));
   if(!food||!Number.isFinite(grams)||grams<1||grams>5000)throw new Error('Please check every food weight');
   entries.push({id:uid(),date,meal,name:food.name,grams,foodId:food.id,foodSource:'photo-guided-estimate',photoBatch:batch,...nutrientsForGrams(food,grams)});
  }
  state.food.push(...entries);foodMeal=meal;notify('Added '+entries.length+' foods');releaseFoodPhoto();
 }
 else if(id==='form-catalogue-food'){
  const food=findFood(modal?.foodId);if(!food)throw new Error('Choose a food');
  const grams=Number(data.get('grams')),meal=String(data.get('meal')||''),date=String(data.get('date')||'');
  if(!Number.isFinite(grams)||grams<1||grams>5000)throw new Error('Enter a portion from 1 to 5,000 g');
  if(!['Breakfast','Lunch','Dinner','Snack'].includes(meal))throw new Error('Choose a meal');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date)))throw new Error('Choose a valid date');
  const values=nutrientsForGrams(food,grams);
  state.food.push({id:uid(),date,name:food.name,meal,grams,foodId:food.id,foodSource:'recomp-estimate-v1',...values});
  foodMeal=meal;notify(`Added ${food.name} · ${grams} g`);
 }
 else if(id==='form-food'){let item={id:uid(),date:data.get('date'),name:String(data.get('name')).trim().slice(0,100),meal:data.get('meal')};const basis=String(data.get('basis')||'total'),eaten=n(data.get('grams'));if(basis!=='total'&&!(eaten>0&&eaten<=5000))throw new Error('Enter how many grams you ate');const factor=basis==='100'?eaten/100:basis==='1'?eaten:1;for(let k of ['calories','protein','carbs','fat','fibre']){const raw=n(data.get(k));if(raw<0||raw>100000)throw new Error('Check the nutrition amounts');item[k]=Math.round(raw*factor*10)/10;}if(basis!=='total')item.grams=eaten;if(!item.name)throw new Error('Enter a food name');state.food.push(item);}
 else if(id==='form-sleep'){const toMin=v=>{const [h,m]=String(v||'').split(':').map(Number);return h*60+m;};const bed=toMin(data.get('bed')),wake=toMin(data.get('wake'));if(!Number.isFinite(bed)||!Number.isFinite(wake))throw new Error('Enter both times');const minutes=((wake-bed)+1440)%1440;if(minutes<60||minutes>16*60)throw new Error('That night looks too short or too long');const date=today();const end=new Date(date+'T'+String(data.get('wake'))+':00').getTime();state.sleep=[...(state.sleep||[]).filter(x=>x.date!==date),{date,start:end-minutes*60000,end,minutes,source:'manual'}].sort((a,b)=>a.date.localeCompare(b.date)).slice(-60);}
 else if(id==='form-weight'){let kg=n(data.get('weight'));if(kg<20||kg>400)throw new Error('Enter a valid body weight');state.weights.push({id:uid(),date:data.get('date'),kg});}
 else if(id==='form-measurement'){let m={id:uid(),date:data.get('date')};for(const [k] of JOURNEY_MEASUREMENTS){let val=data.get(k);m[k]=val===''?'':n(val);}state.measurements.push(m);}
 else if(id==='form-photo'){const file=data.get('photo');if(!(file instanceof File)||!file.size)throw new Error('Choose a photograph');if(file.size>40*1024*1024)throw new Error('Photo is too large (maximum 40 MB)');if(!file.type.startsWith('image/'))throw new Error('Choose an image file');const blob=await makePhotoJpeg(file);await savePhotoBlob(blob,data.get('date'),data.get('view'));return;}
 else if(id==='form-activity'){let entry={date:data.get('date'),steps:Math.max(0,n(data.get('steps'))),activeCalories:Math.max(0,n(data.get('activeCalories')))};state.activity=state.activity.filter(a=>a.date!==entry.date);state.activity.push(entry);}
 else if(id==='form-task'){let name=String(data.get('name')).trim();if(!name)throw new Error('Enter a task');state.tasks.push({id:uid(),label:name,auto:null});}
 else if(id==='form-edit-task'){let t=todaysTasks().find(x=>x.id===modal.id),name=String(data.get('name')).trim();if(!t||!name)throw new Error('Enter a valid task');t.label=name.slice(0,100);}
 else if(id==='form-session-exercise'){
  const session=state.session;if(!session)throw new Error('Start a workout first');
  const name=String(data.get('name')||'').trim().slice(0,90),sets=Number(data.get('sets')),reps=Number(data.get('reps')),kg=Number(data.get('kg')),rest=Number(data.get('rest'));
  if(!name||!Number.isInteger(sets)||sets<1||sets>12||!Number.isInteger(reps)||reps<0||reps>2000||!Number.isFinite(kg)||kg<0||kg>2000||!Number.isInteger(rest)||rest<0||rest>1800)throw new Error('Please check all exercise fields');
  const spec=['custom-ex-'+uid(),name,sets,reps,kg,rest,[]];
  session.exercises.push(mkEx(...spec));
  if(data.get('saveToTemplate')==='on'){
    const original=templateById(session.templateId);if(original)original.items.push(spec);
  }
  session.activeIndex=session.exercises.length-1;exerciseOpen=session.activeIndex;
  modal=null;await persist();render();haptic('success');return;
 }
 else if(id==='form-new-template'){
  const name=String(data.get('name')||'').trim().slice(0,70);if(!name)throw new Error('Enter a workout name');
  const newId='custom-'+uid();state.templates.push({id:newId,name,subtitle:'Custom plan',items:[]});
  modal={type:'edit-template',id:newId};await persist();render();haptic('success');return;
 }
 else if(id==='form-rename-template'){
  const t=templateById(modal.id),name=String(data.get('name')||'').trim().slice(0,70);
  if(!t||!name)throw new Error('Enter a workout name');t.name=name;
  modal={type:'edit-template',id:t.id};await persist();render();haptic('check');return;
 }
 else if(id==='form-custom-giant-set'){
  const t=templateById(modal?.id);if(!t)throw new Error('Workout plan is no longer available');
  const next=saveCustomGiantSet(t,{
   groupId:modal.groupId||null,
   indices:data.getAll('member').map(Number),
   rounds:Number(data.get('rounds')),
   restSeconds:Number(data.get('restSeconds')),
   notes:String(data.get('groupNotes')||'')
  });
  state.templates=state.templates.map(plan=>plan===t?next:plan);
  modal={type:'edit-template',id:next.id};
  await persist();render();haptic('success');notify('Giant set saved for future workouts');return;
 }
 else if(id==='form-template-exercise'){
  const t=templateById(modal.id),ix=modal.index,name=String(data.get('name')||'').trim().slice(0,90);
  if(!t||!name)throw new Error('Enter a valid exercise name');
  const sets=Number(data.get('sets')),reps=Number(data.get('reps')),kg=Number(data.get('kg')),rest=Number(data.get('rest'));
  if(!Number.isInteger(sets)||sets<1||sets>12||!Number.isInteger(reps)||reps<0||reps>2000||!Number.isFinite(kg)||kg<0||kg>2000||!Number.isInteger(rest)||rest<0||rest>1800)throw new Error('Check exercise sets, reps, weight and rest duration');
  const alternatives=String(data.get('alternatives')||'').split(',').map(x=>x.trim().slice(0,90)).filter(Boolean).slice(0,8);
  const eid=ix==null?'custom-ex-'+uid():t.items[ix]?.[0];
  if(!eid)throw new Error('Exercise no longer available');
  const previous=ix==null?null:t.items[ix];
  const remembered=previous?.[1]===name?previous[7]:undefined;
  const unit=String(data.get('unit')||'reps'),target=String(data.get('target')||'').trim().slice(0,100),coachNotes=String(data.get('coachNotes')||'').slice(0,1200);
   if(!['reps','seconds','minutes'].includes(unit))throw new Error('Choose a valid unit');
   const item=[eid,name,sets,reps,kg,rest,alternatives,Array.isArray(remembered)?remembered.slice(0,sets):undefined,coachNotes,target,unit,previous?.[11],previous?.[12]];
  if(ix==null)t.items.push(item);else t.items[ix]=item;
  modal={type:'edit-template',id:t.id};await persist();render();haptic('check');return;
 }
 else if(id==='form-water-config'){let amount=n(data.get('waterDefault')),goal=n(data.get('waterGoal'));if(amount<1||amount>5000||goal<1||goal>15000)throw new Error('Check your water amounts');state.waterDefault=Math.round(amount);state.goals.water=Math.round(goal);}
 else if(id==='form-rest-setting'){state.session.exercises[modal.index].restSeconds=Math.max(0,Math.min(1800,n(data.get('seconds'))));}
 else if(id==='form-swap'){let e=state.session.exercises[modal.index],newName=String(data.get('custom')).trim()||String(data.get('exercise')).trim();if(!newName)throw new Error('Choose an exercise');e.swappedFrom=e.swappedFrom||e.name;e.name=newName;for(const set of e.sets){if(!set.done)set.kg=0;}}
 else if(id==='form-notes'){state.session.exercises[modal.index].notes=String(data.get('notes')).slice(0,500);}
 else if(id==='form-clerk'){saveClerkKey(String(data.get('key')));notify('Clerk public key saved. Tap Continue with Google to test it.');}
 else if(id==='form-cloud'){cloud.saveConfig(String(data.get('url')),String(data.get('key')));notify('Cloud configuration saved');}
 else if(id==='settings-goals'){const next=validateGoalDraft(readGoalDraft(form));const previousGoals=state.goals,previousDraft=goalDraft;goalDraft=null;state.goals={...state.goals,...next};try{await commit();}catch(error){state.goals=previousGoals;goalDraft=previousDraft;render();throw error;}notify('Targets updated. Aim high.');return;}
 else return;
 modal=null;await commit();if(taskCelebration!==today())playUiSound('success');}

// A soft tap across every view, including the modular nutrition interface.
// A listener in capture phase keeps it working without changing screen handlers.
document.addEventListener('click',event=>{
 const control=event.target.closest?.('button,[role="button"],a[href]');
 if(!control||control.matches(':disabled,[aria-disabled="true"]'))return;
 const action=control.dataset.action||'';
 if(['test-app-sound','test-water-sound','test-chime','test-haptics','metric-water','water-plus','water-minus','quick-water','undo-water'].includes(action))return;
 playUiSound(action==='tab'?'navigate':'tap');
},true);

// Hold to confirm, sliding labels, foil and scroll fades. A plain tap on a hold button only shows a reminder.
initPremiumTouches({hint:notify});
// Rest timer: buzz from the lock screen while Recomp is in the background, beep in-app otherwise.
document.addEventListener('visibilitychange',()=>{if(document.hidden)void scheduleRestAlert(state?.session,{sound:state?.preferences?.restSound,silent:state?.preferences?.restAlertSound===false});else void cancelRestAlert();});
document.addEventListener('click',async event=>{const target=event.target.closest('[data-action]');if(!target){if(foodMenuOpen&&!event.target.closest('#food-fab-cluster'))toggleFoodMenu(false);return;}if(target.dataset.action==='close-modal'&&target.classList.contains('modal-shade')&&event.target!==target)return;event.preventDefault();try{await handleAction(target,event);}catch(err){console.error(err);notify(err.message||'Something went wrong');}});
document.addEventListener('submit',async event=>{const form=event.target;if(!form.id)return;event.preventDefault();if(form.dataset.submitting==='yes')return;form.dataset.submitting='yes';try{await onSubmit(form);}catch(err){console.error(err);notify(err.message||'Could not save the entry');}finally{delete form.dataset.submitting;}});
// Preserve every settings target, including temporarily empty fields, during unrelated redraws.
document.addEventListener('click',event=>{
 const summary=event.target.closest?.('#settings-cloud-details > summary');
 if(summary)settingsCloudOpen=!summary.parentElement.open;
},true);
document.addEventListener('input',event=>{if(event.target.matches?.('#settings-goals input[name]'))goalDraft=readGoalDraft(event.target.form);});
document.addEventListener('input',event=>{if(event.target.id!=='you-day-note'||!noteSavedFor)return;noteSavedFor=null;setDynamicLabel(event.target.form?.querySelector('[data-dyn="day-note"]'),'Update note');});
// Mirror the first working weight as soon as it is typed, without touching
// separately edited sets or another exercise.
document.addEventListener('input',event=>{
 const el=event.target;
 if(!el.matches('input[data-setfield="kg"][data-set="0"]'))return;
 const i=Number(el.dataset.ex),exercise=state.session?.exercises?.[i];
 if(!exercise)return;
 const first=Math.max(0,n(el.value));exercise.sets[0].kg=first;
 exercise.sets.slice(1).forEach((set,offset)=>{
  if(set.done||set.manualKg)return;
  set.kg=first;
  const sibling=document.querySelector(`input[data-setfield="kg"][data-ex="${i}"][data-set="${offset+1}"]`);
  if(sibling)sibling.value=first>0?String(first):'';
 });
});
document.addEventListener('change',async event=>{
 const el=event.target;
 if(el.matches('#you-day-note-form input[name="mood"]')){
  const form=el.form;await saveDayNote(form.dataset.date,{text:form.querySelector('#you-day-note')?.value||'',mood:el.value});noteSavedFor=form.dataset.date;
  const keep=form.querySelector('#you-day-note')?.value;render();const area=document.getElementById('you-day-note');if(area&&keep!=null)area.value=keep;return;
 }
 if(el.matches('[data-you-habit]')){
  const date=today(),previousStreak=habitStreak(getYouData(),date);
  setYouHabit(el.dataset.youHabit,date,el.checked);
  const currentStreak=habitStreak(getYouData(),date);
  haptic('check');render();
  if(el.checked&&tab==='you'){
   const updatedHabit=[...document.querySelectorAll('[data-you-habit]')].find(item=>item.dataset.youHabit===el.dataset.youHabit);
   if(updatedHabit)runMotion('playHabitCheck',updatedHabit.closest('label'));
  }
  // Play only for a genuinely completed new milestone, at most once per day.
  if(el.checked&&currentStreak>previousStreak&&[7,14,30,60,100,365].includes(currentStreak)){
   const key='recomp-streak-motion-v1',value=date+':'+currentStreak;
   try{
    if(localStorage.getItem(key)!==value){
     localStorage.setItem(key,value);
     if(tab==='you')runMotion('playStreakMilestone',document.getElementById('app'));
    }
   }catch{if(tab==='you')runMotion('playStreakMilestone',document.getElementById('app'));}
  }
  return;
 }
 if(el.id==='personal-plan-file'&&modal?.type==='personal-plan-import'){
  const file=el.files?.[0];if(!file)return;
  personalImportReview=null;
  if(file.size>300000||file.size===0){notify('Select JSON smaller than 300 KB.');return;}
  if(!/\.json$/i.test(file.name)){notify('Only Recomp .json plans are supported right now.');return;}
  try{personalImportReview=parsePersonalPlan(await file.text());render();notify('Plan validated. Review workouts and targets before applying.');}
  catch(err){render();notify(err.message||'Could not read this plan.');}
  return;
 }

 if(el.id==='food-photo-input'&&modal?.type==='food-photo'){
  const file=el.files?.[0];if(!file)return;
  if(!file.type.startsWith('image/')||file.size>15*1024*1024){notify('Choose an image smaller than 15 MB');el.value='';return;}
  if(foodPhotoUrl)URL.revokeObjectURL(foodPhotoUrl);
  foodPhotoUrl=URL.createObjectURL(file);
  const preview=document.getElementById('meal-photo-preview');if(preview)preview.innerHTML=`<img src="${foodPhotoUrl}" alt="Your selected meal photograph"/>`;
  return;
 }
 if(el.matches('[data-photo-line]')&&modal?.type==='food-photo'){
  const line=photoMealItems.find(item=>item.id===el.dataset.photoLine);
  if(line&&Number.isFinite(Number(el.value))&&Number(el.value)>=1&&Number(el.value)<=5000)line.grams=Number(el.value);
  const total=document.getElementById('photo-total-preview');if(total){const vals={calories:0,protein:0,carbs:0,fat:0,fibre:0};for(const f of photoMealItems){const item=findFood(f.foodId);if(!item)continue;const v=nutrientsForGrams(item,f.grams);for(const k of Object.keys(vals))vals[k]+=v[k];}total.innerHTML=foodNutritionPreview(vals);}return;
 }
});
document.addEventListener('change',async event=>{const el=event.target;
if(el.matches?.('[data-change="auto-backup-frequency"]')){state.autoBackup={...autoBackupSettings(state.autoBackup),frequency:el.value};await persist();render();notify(el.value==='daily'?'Backing up every day.':'Backing up every week.');runAutoBackup().catch(console.warn);return;}
if(el.name==='palette'&&el.closest?.('.palette-picker')){
 state.preferences??={haptics:true,waterSound:true};
 state.preferences.palette=normalisePalette(el.value);
 applyTheme();haptic('tap');await persist();render();notify(paletteById(el.value).name+' theme on.');return;
}
if(el.id==='appearance-mode'){
 state.preferences??={haptics:true,waterSound:true};
 state.preferences.themeMode=el.value;
 applyTheme();await persist();render();return;
}

if(el.name==='rest-sound'&&el.checked){state.preferences=state.preferences||{};state.preferences.restSound=validRestSound(el.value);playRestSound(state.preferences.restSound);await persist();render();return;}
if(el.id==='enable-rest-sound'||el.id==='enable-rest-ticks'){state.preferences=state.preferences||{};state.preferences[el.id==='enable-rest-sound'?'restAlertSound':'restTicks']=el.checked;await persist();render();notify(el.id==='enable-rest-sound'?(el.checked?'Rest sound on':'Rest ends with a buzz only'):(el.checked?'Countdown ticks on':'Countdown ticks off'));return;}
if(el.id==='enable-haptics'||el.id==='enable-water-sound'||el.id==='enable-app-sounds'){
 state.preferences??={haptics:true,waterSound:true};
 state.preferences[el.id==='enable-haptics'?'haptics':el.id==='enable-water-sound'?'waterSound':'appSounds']=el.checked;
 if(el.id==='enable-app-sounds'&&el.checked)playUiSound('check');
 await persist();notify(el.id==='enable-haptics'?(el.checked?'Haptics enabled':'Haptics disabled'):el.id==='enable-water-sound'?(el.checked?'Water sound enabled':'Water sound muted'):(el.checked?'App sounds enabled':'App sounds muted'));
 return;
}
if(el.matches('[data-setfield]')){
 const i=Number(el.dataset.ex),j=Number(el.dataset.set),field=el.dataset.setfield;
 const exercise=state.session?.exercises?.[i],set=exercise?.sets?.[j];if(!set)return;
 set[field]=Math.max(0,n(el.value));
 if(field==='kg'){
  set.manualKg=j!==0 && el.value.trim()!=='';
  if(j===0){
   // Fill untouched later sets. Never replace completed or manually adjusted weights.
   for(let k=1;k<exercise.sets.length;k++){
    const target=exercise.sets[k];if(target.done||target.manualKg)continue;
    target.kg=set.kg;
    const input=document.querySelector(`input[data-setfield="kg"][data-ex="${i}"][data-set="${k}"]`);
    if(input)input.value=set.kg>0?String(set.kg):'';
   }
  }
 }
 await persist();
}
if(el.matches('[data-task-id]')){const date=today(),id=el.dataset.taskId;taskActionsId=null;state.taskChecks[date]??={};state.taskChecks[date][id]=el.checked;haptic('check');playUiSound(el.checked?'check':'uncheck');await commit();}
if(el.id==='auto-cloud-sync'){localStorage.setItem('recomp-auto-sync',el.checked?'yes':'no');notify(el.checked?'Automatic cloud backup enabled':'Automatic cloud backup disabled');}
if(el.id==='compare-view'){compareView=el.value;const photos=state.photos.filter(p=>p.view===compareView).sort((a,b)=>a.date.localeCompare(b.date));const options=photos.map(p=>`<option value="${p.id}">${dateDisplay(p.date)}</option>`).join('');$('#compare-first').innerHTML=options;$('#compare-second').innerHTML=options;updateCompare();}
if(el.id==='compare-first'||el.id==='compare-second')updateCompare();
if(el.id==='guide-view'){guideView=el.value;updateGuideReference();}
if(el.id==='guide-date')guideDate=el.value;
if(el.id==='import-workouts-file'&&el.files?.[0])try{await importWorkoutsFile(el.files[0]);}catch(err){console.error(err);notify(err.message||'That file could not be imported');}finally{el.value='';}
if(el.dataset.kitPlace){ensurePlaces();const p=state.places.find(x=>x.id===el.dataset.kitPlace);if(p){p.kit=el.checked?[...new Set([...p.kit,el.dataset.kit])]:p.kit.filter(k=>k!==el.dataset.kit);await persist();}}
if(el.id==='import-file'&&el.files?.[0])try{await importData(el.files[0]);}catch(err){console.error(err);notify(err.message||'Backup could not be imported');}
});

// The dashboard keeps editing controls out of sight until a deliberate long press.
function showTaskActions(id){
 if(tab!=='home'||modal||!state.tasks.some(t=>t.id===id))return;
 taskActionsId=id;suppressTaskClickUntil=Date.now()+850;
 haptic('hold');render();
}
function clearTaskHold(){if(taskHoldTimer!==null)clearTimeout(taskHoldTimer);taskHoldTimer=null;taskHoldPoint=null;}
document.addEventListener('pointerdown',event=>{
 if(event.button!==0||modal||tab!=='home')return;
 const row=event.target.closest('.dashboard-tasks [data-task-row]');
 if(!row||event.target.closest('input,button'))return;
 clearTaskHold();taskHoldPoint={x:event.clientX,y:event.clientY,id:row.dataset.taskRow};
 taskHoldTimer=setTimeout(()=>{const id=taskHoldPoint?.id;clearTaskHold();if(id)showTaskActions(id);},560);
},{passive:true});
document.addEventListener('pointermove',event=>{
 if(taskHoldPoint && Math.hypot(event.clientX-taskHoldPoint.x,event.clientY-taskHoldPoint.y)>12)clearTaskHold();
},{passive:true});
document.addEventListener('pointerup',clearTaskHold,{passive:true});
document.addEventListener('pointercancel',clearTaskHold,{passive:true});
document.addEventListener('contextmenu',event=>{
 const row=event.target.closest('.dashboard-tasks [data-task-row]');
 if(!row)return;
 event.preventDefault();clearTaskHold();showTaskActions(row.dataset.taskRow);
});
document.addEventListener('click',event=>{
 const row=event.target.closest('.dashboard-tasks [data-task-row]');
 if(row && Date.now()<suppressTaskClickUntil && event.target.closest('.task-check-label')){
   event.preventDefault();event.stopImmediatePropagation();return;
 }
 if(taskActionsId && (!row||row.dataset.taskRow!==taskActionsId))taskActionsId=null;
},true);
document.addEventListener('keydown',event=>{
 const row=event.target.closest?.('.dashboard-tasks [data-task-row]');
 if(row && ((event.shiftKey&&event.key==='F10')||event.key==='ContextMenu'||event.key==='Enter')){
   event.preventDefault();showTaskActions(row.dataset.taskRow);
 }
});

// Workout plan editing stays hidden until a deliberate long press / keyboard menu.
function clearPlanHold(){if(planHoldTimer!==null)clearTimeout(planHoldTimer);planHoldTimer=null;planHoldPoint=null;}
function revealPlanEditor(id){
 if(tab!=='workouts'||modal||!state.templates.some(t=>t.id===id))return;
 planActionsId=id;haptic('hold');render();
}
// v3.25: search the Workouts list as you type, without re-rendering the page.
document.addEventListener('input',event=>{
 const input=event.target.closest?.('[data-plan-search]');if(!input)return;
 planQuery=input.value;
 const q=planQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
 let shown=0;
 for(const row of document.querySelectorAll('[data-plan-row]')){
  const okFilter=planFilter==='all'||String(row.dataset.focus||'').split(' ').includes(planFilter);
  const okQuery=q.every(w=>String(row.dataset.search||'').includes(w));
  row.hidden=!(okFilter&&okQuery);if(!row.hidden)shown++;
 }
 const none=document.querySelector('.wl-none');if(none)none.hidden=shown>0;
});
document.addEventListener('pointerdown',event=>{
 if(event.button!==0||tab!=='workouts'||modal||state.session&&!state.session.minimized)return;
 const card=event.target.closest('[data-plan-card]');
 if(!card||event.target.closest('button,input,select,textarea,a'))return;
 clearPlanHold();planHoldPoint={x:event.clientX,y:event.clientY,id:card.dataset.planCard};
 planHoldTimer=setTimeout(()=>{const id=planHoldPoint?.id;clearPlanHold();if(id)revealPlanEditor(id);},520);
},{passive:true});
document.addEventListener('pointermove',event=>{
 if(planHoldPoint&&Math.hypot(event.clientX-planHoldPoint.x,event.clientY-planHoldPoint.y)>13)clearPlanHold();
},{passive:true});
document.addEventListener('pointerup',clearPlanHold,{passive:true});
document.addEventListener('pointercancel',clearPlanHold,{passive:true});
document.addEventListener('contextmenu',event=>{
 const card=event.target.closest('[data-plan-card]');if(!card)return;
 event.preventDefault();clearPlanHold();revealPlanEditor(card.dataset.planCard);
});
document.addEventListener('keydown',event=>{
 const card=event.target.closest?.('[data-plan-card]');
 if(card&&((event.shiftKey&&event.key==='F10')||event.key==='ContextMenu'||event.key==='Enter')){
  event.preventDefault();revealPlanEditor(card.dataset.planCard);
 }
});
// The meal guide uses press-and-hold to expose edit/delete, just like workout plans.
function clearMealGuideHold(){if(mealGuideHoldTimer!==null)clearTimeout(mealGuideHoldTimer);mealGuideHoldTimer=null;mealGuideHoldPoint=null;}
function showMealGuideActions(id){
 if((tab!=='nutrition'||modal)&&modal?.type!=='meal-guide'||!mealGuideItems().some(x=>x.id===id))return;
 mealGuideActionsId=id;haptic('hold');render();
}
document.addEventListener('pointerdown',event=>{
 if(event.button!==0||(tab!=='nutrition'||modal)&&modal?.type!=='meal-guide')return;
 const item=event.target.closest('[data-guide-item]');
 if(!item||event.target.closest('button,input,textarea,select,a'))return;
 clearMealGuideHold();mealGuideHoldPoint={x:event.clientX,y:event.clientY,id:item.dataset.guideItem};
 mealGuideHoldTimer=setTimeout(()=>{const id=mealGuideHoldPoint?.id;clearMealGuideHold();if(id)showMealGuideActions(id);},520);
},{passive:true});
document.addEventListener('pointermove',event=>{
 if(mealGuideHoldPoint&&Math.hypot(event.clientX-mealGuideHoldPoint.x,event.clientY-mealGuideHoldPoint.y)>12)clearMealGuideHold();
},{passive:true});
document.addEventListener('pointerup',clearMealGuideHold,{passive:true});
document.addEventListener('pointercancel',clearMealGuideHold,{passive:true});
document.addEventListener('contextmenu',event=>{
 const item=event.target.closest('[data-guide-item]');if(!item)return;
 event.preventDefault();clearMealGuideHold();showMealGuideActions(item.dataset.guideItem);
});
document.addEventListener('keydown',event=>{
 const item=event.target.closest?.('[data-guide-item]');
 if(item&&((event.shiftKey&&event.key==='F10')||event.key==='ContextMenu'||event.key==='Enter'||event.key===' ')){
  event.preventDefault();showMealGuideActions(item.dataset.guideItem);
 }
});
document.addEventListener('click',event=>{
 if(!mealGuideActionsId)return;
 const item=event.target.closest?.('[data-guide-item]');
 if(!item||item.dataset.guideItem!==mealGuideActionsId){mealGuideActionsId=null;}
},true);

// Horizontal page gestures, without hijacking vertical scroll, fields or active workouts.
const swipeTabs=['home','workouts','nutrition','body','you'];
// A touch that starts inside anything that scrolls sideways (chip rows, carousels) belongs to that element.
function insideHorizontalScroller(el){for(let n=el;n&&n!==document.body;n=n.parentElement){if(n.scrollWidth>n.clientWidth+2){const o=getComputedStyle(n).overflowX;if(o==='auto'||o==='scroll')return true;}}return false;}
function canSwipePages(){return window.matchMedia('(max-width:760px)').matches &&
  !modal && !restSheet && !(state?.session && !state.session.minimized && tab==='workouts') && swipeTabs.includes(tab);
}
document.addEventListener('touchstart',event=>{
 swipeGesture=null;
 if(!canSwipePages()||event.touches.length!==1)return;
 const target=event.target;
 if(target.closest('input,textarea,select,[contenteditable="true"],.tab-row,.photo-compare,.chart-bars,.video-embed,.modal-shade,.timer-sheet,.water-stepper,[role="slider"],.part-chips,.mw-tabs,.rest-float'))return;
 if(insideHorizontalScroller(target))return;
 const touch=event.touches[0];
 if(touch.clientX<22 || touch.clientX>window.innerWidth-22)return; // Android system back gestures
 swipeGesture={x:touch.clientX,y:touch.clientY,time:Date.now(),tab,tracking:false,frame:null};
},{passive:true});
document.addEventListener('touchmove',event=>{
 const g=swipeGesture;if(!g||!canSwipePages()||event.touches.length!==1)return;
 const t=event.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
 if(Math.abs(dx)<13||Math.abs(dx)<Math.abs(dy)*1.5)return;
 // Navigation wraps from Home to Body and Body to Home.
 g.tracking=true;
 if(g.frame)cancelAnimationFrame(g.frame);
 g.frame=requestAnimationFrame(()=>{const main=$('.main');if(main){main.style.transform=`translate3d(${Math.max(-42,Math.min(42,dx*.17))}px,0,0)`;main.style.opacity=String(Math.max(.8,1-Math.abs(dx)/650));}});
},{passive:true});
document.addEventListener('touchend',event=>{
 const g=swipeGesture;swipeGesture=null;if(g?.frame)cancelAnimationFrame(g.frame);
 const main=$('.main');if(main){main.style.transform='';main.style.opacity='';}
 if(!g||!canSwipePages()||g.tab!==tab||event.changedTouches.length!==1)return;
 const t=event.changedTouches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
 if(Math.abs(dx)<75 || Math.abs(dx)<Math.abs(dy)*1.5 || Date.now()-g.time>1300)return;
 const index=swipeTabs.indexOf(tab),direction=dx<0?1:-1;
 const next=(index+direction+swipeTabs.length)%swipeTabs.length;
 event.preventDefault();taskActionsId=null;setTab(swipeTabs[next],direction);
},{passive:false});
document.addEventListener('touchcancel',()=>{if(swipeGesture?.frame)cancelAnimationFrame(swipeGesture.frame);swipeGesture=null;const main=$('.main');if(main){main.style.transform='';main.style.opacity='';}},{passive:true});

 document.addEventListener('input',event=>{
  const el=event.target;
  if(el.id==='barcode-grams'&&modal?.type==='barcode-portion'){
   const amount=Number(el.value);if(Number.isFinite(amount)&&amount>=1&&amount<=5000){modal.grams=amount;const preview=document.getElementById('barcode-macros');if(preview)preview.innerHTML=barcodePreview(modal.product,barcodeNutrients(modal.product,amount));}
  }
  if(el.id==='photo-food-search'&&modal?.type==='food-photo'){
   photoSearchQuery=el.value;const results=document.getElementById('photo-food-results');if(results)results.innerHTML=searchFoods(el.value,8).map(f=>`<button type="button" class="photo-food-match" data-action="photo-food-add" data-id="${escapeHtml(f.id)}">${svg('plus','tiny-icon')} ${escapeHtml(f.name)}</button>`).join('');
  }
  if(el.id==='food-search-input'&&modal?.type==='food-search'){
   modal.query=el.value;
   const results=$('#food-search-results');if(results)results.innerHTML=foodSearchResults(el.value);
  }
  if(el.id==='food-grams'&&modal?.type==='food-portion'){
   const food=findFood(modal.foodId),preview=$('#food-preview-macros');
   if(!food||!preview)return;
   const grams=Number(el.value);
   if(Number.isFinite(grams)&&grams>0&&grams<=5000){modal.grams=grams;preview.innerHTML=foodNutritionPreview(nutrientsForGrams(food,grams));}
   else preview.innerHTML='<p class="hint">Enter a portion between 1 and 5,000 g.</p>';
  }
 });
 document.addEventListener('input',event=>{if(event.target.id==='compare-range'){const pct=Number(event.target.value);const layer=$('#compare-before-layer'),handle=$('#compare-handle');if(layer)layer.style.clipPath=`inset(0 ${100-pct}% 0 0)`;if(handle)handle.style.left=pct+'%';}});

document.addEventListener('keydown',event=>{if(event.key==='Escape'){if(confirmation){event.preventDefault();settleConfirmation(false);return;}if(modal){if(modal.type==='photo-guide')stopGuideCamera().catch(console.warn);leaveFoodModal().catch(console.warn);modal=null;render();}else if(restSheet){restSheet=false;render();}}if((event.key==='Enter'||event.key===' ')&&event.target.classList?.contains('floating-workout')){event.preventDefault();event.target.click();}});

// Do not interrupt a workout when an updated service worker becomes active.
function showUpdateNotice(){
 if(document.querySelector('.recomp-update-notice'))return;
 const banner=document.createElement('aside');
 banner.className='recomp-update-notice';
 banner.setAttribute('role','status');
 const message=document.createElement('span');
 message.textContent='Recomp update ready. Your saved records are safe.';
 const button=document.createElement('button');
 button.type='button';button.textContent='Reload';
 button.addEventListener('click',()=>window.location.reload());
 banner.append(message,button);
 document.body.appendChild(banner);
}
async function init(){try{
 if(window.Capacitor?.isNativePlatform?.())document.documentElement.classList.add('recomp-native');
 const saved=await get('state');
 const hadSavedState=Boolean(saved&&typeof saved==='object'&&!Array.isArray(saved));
 state=hadSavedState?saved:INITIAL();
 // Previous Recomp users already have targets: don't interrupt them.
 if(hadSavedState&&typeof state.dailyTargetsOnboarded!=='boolean')state.dailyTargetsOnboarded=true;
  if(hadSavedState&&!FITNESS_MODES.includes(state.fitnessMode))state.fitnessMode='advanced'; // No re-onboarding for existing users.
 const defaults=INITIAL();
 // Safely repair an old or partial schema in memory, preserving all existing logs.
 if(!state.goals||typeof state.goals!=='object')state.goals=defaults.goals;
 else state.goals={...defaults.goals,...state.goals};
 if(!state.dayNotes||typeof state.dayNotes!=='object'||Array.isArray(state.dayNotes))state.dayNotes={};
 state.reminders=cleanReminders(state.reminders);
 for(const key of ['food','savedMeals','water','activity','weights','measurements','photos','workoutHistory','templates']){
  if(!Array.isArray(state[key]))state[key]=defaults[key];
 }
 // One-time FTS expansion. Keep existing edits, session records and personal workout plans.
 if(hadSavedState && Number(state.ftsWorkoutImportVersion||0)<5){
  const previousVersion=Number(state.ftsWorkoutImportVersion||0);
  if(previousVersion<2)state.templates=mergeFtsWorkoutExpansion(state.templates);
  if(previousVersion<3)state.templates=mergeFtsFinalWorkouts(state.templates);
  // Version 3 shipped an intentionally empty Workout 40. Replace only that untouched
  // placeholder after verifying its Strength exercises in the FTS screen recording.
  if(previousVersion>=3){
   const empty=state.templates.find(t=>t?.id==='fts-workout-40');
   if(empty?.name==='Workout 40 · Details needed (video unclear)' && Array.isArray(empty.items) && empty.items.length===0){
    const verified=FTS_WORKOUTS_16_TO_41.find(t=>t.id==='fts-workout-40');
    if(verified)state.templates=state.templates.map(t=>t===empty?structuredClone(verified):t);
   }
  }
  // Finish only the three previously marked incomplete FTS groups (17, 24, 29).
  // Existing edited sets, personal plans and workout history are not replaced.
  state.templates=mergeFtsReviewedWorkouts(state.templates);
  state.ftsWorkoutImportVersion=5;
  await put('state',state);
 }
 if(state.session&&(!Array.isArray(state.session.exercises)||!Number.isFinite(Number(state.session.startedAt)))){
  // Do not erase the original stored state during recovery.
  state.session=null;
 }
 if(!Number.isFinite(n(state.waterDefault))||n(state.waterDefault)<=0)state.waterDefault=250;if(!Array.isArray(state.tasks))state.tasks=INITIAL().tasks;if(!Array.isArray(state.dailyTasks))state.dailyTasks=[];if(!state.dailyTaskPlanning||typeof state.dailyTaskPlanning!=='object')state.dailyTaskPlanning=null;if(!state.preferences||typeof state.preferences!=='object')state.preferences={haptics:true,waterSound:true};if(!['system','light','dark'].includes(state.preferences.themeMode))state.preferences.themeMode='system';if(!state.taskChecks || typeof state.taskChecks!=='object')state.taskChecks={};if(!Array.isArray(state.mealGuideItems))state.mealGuideItems=structuredClone(DEFAULT_MEAL_GUIDE);const defaultBreakfast=state.mealGuideItems.find(item=>item.id==='guide-breakfast');if(defaultBreakfast?.label==='Breakfast'&&defaultBreakfast.description==='2 eggs + 1 slice of toast')defaultBreakfast.label='Eggs & toast';tab=['home','workouts','nutrition','body','settings'].includes(state.lastTab)?state.lastTab:'home';
 if(state.lastBodyPanel==='weight'){state.lastBodyPanel='measurements';state.lastMeasurePart='weight';}
 bodyPanel=state.lastBodyPanel==='photos'?'photos':'measurements';
 state.preferences??={};
 if(state.preferences.measureUnit!=='cm'&&state.preferences.measureUnit!=='in')state.preferences.measureUnit=state.measurements.length?'in':'cm';
 nutritionPanel=['diary','favourites'].includes(state.lastNutritionPanel)?state.lastNutritionPanel:'diary';
 if(state.session){
  exerciseOpen=state.session.activeIndex||0;
  // A focused workout should restore as focused. A minimised session must NOT hijack the last tab.
  if(!state.session.minimized && tab!=='workouts')state.session.minimized=true;
 }
 // APK: Android's Back button goes through one handler (back-navigation.js
 // sets the order). The website keeps the browser-history approach below.
 const nativeApp=window.Capacitor?.isNativePlatform?.()?window.Capacitor?.Plugins?.App:null;
 if(typeof nativeApp?.addListener==='function'){
  nativeBack=true;
  try{nativeApp.addListener('backButton',()=>{handleAndroidBack().catch(console.error);});}
  catch(error){nativeBack=false;console.warn('Android Back handler unavailable:',error?.message);}
 }
 // Register each Recomp page in WebView history so browser Back navigates
 // to Home from Settings instead of closing the app. Workout Back keeps its
 // own independent history sentinel for minimising active sessions.
 if(!nativeBack){
 // Website Back inside Settings: a category page returns to the Settings menu.
 // Registered before page history so it sees the event first.
 window.addEventListener('popstate',event=>{
  if(!state||tab!=='settings'||!settingsPage||event.state?.recompSettingsPage)return;
  settingsPage=null;window.scrollTo({top:0,behavior:'instant'});render();
 });
 pageHistory=createPageHistory({
  history:window.history,
  subscribe:(name,callback)=>window.addEventListener(name,callback),
  initialPage:tab,
  onNavigate:next=>{
   if(!state||next===tab)return;
   historyPanel=null;planActionsId=null;mealGuideActionsId=null;
   motionChange(()=>{window.scrollTo({top:0,behavior:'instant'});tab=next;state.lastTab=next;render();},'tab');
   persist().catch(console.error);
  }
 });
 // A same-page history entry allows Android / Chrome Back to minimise rather than exit.
 // It also closes in-app overlays before minimising. The current session is persisted.
 workoutBackGuard=createWorkoutBackGuard({
  history:window.history,
  subscribe:(name,callback)=>window.addEventListener(name,callback),
  shouldGuard:()=>Boolean(state.session&&!state.session.minimized&&tab==='workouts'),
  onBack:()=>{
   if(confirmation){settleConfirmation(false);return true;}
   if(modal){
    if(modal.type==='photo-guide')stopGuideCamera().catch(console.warn);
    leaveFoodModal().catch(console.warn);
    modal=null;render();return true;
   }
   if(restSheet){restSheet=false;render();return true;}
   if(state.session&&!state.session.minimized&&tab==='workouts'){
    state.session.minimized=true;restSheet=false;
    tab='home';state.lastTab='home';
    render();persist().catch(console.error);
   }
   return false;
  }
 });
 }
 // Seed completion state before first paint: opening the app never replays the celebration.
 wasAllTasksComplete=allTasksComplete();
 applyOnlineFoodCatalogue(SUPPLEMENTAL_RECIPE_ESTIMATES);
 // Render immediately; failed IndexedDB writes and slow photo loads cannot block startup.
 render();
 void startOnlineCatalogue();
 if(tab==='you'&&isNativeWellbeingAvailable())refreshWellbeingQuietly().catch(console.warn);
 // Reminders: Android keeps them scheduled with the system, the website checks while open.
 if(nativeRemindersAvailable()){
  onReminderTap(dest=>{if(state&&dest!==tab)setTab(dest);});
  applyReminders(state.reminders).catch(console.warn);
  exactAlarmStatus().then(v=>{exactAlarm=v;}).catch(()=>{});
 }else setInterval(checkWebReminders,30000);
 // The approved Pulse intro overlays the first app paint, then gracefully disappears.
 // Keep the approved intro for at least 2.5 seconds; slow boots add no further delay.
 // Reduced-motion users enter immediately. No training data is accessed here.
 const pulse=document.getElementById('recomp-pulse');
 if(pulse){
  const still=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const elapsed=window.performance?.now?.()??0;
  const hold=still?0:Math.max(0,2500-elapsed);
  window.setTimeout(()=>{
   pulse.classList.add('rb-leaving');
   window.setTimeout(()=>pulse.remove(),still?0:320);
  },hold);
 }
 if(!reducedMotion()){const first=document.querySelector('.main');first?.classList.add('page-enter');setTimeout(()=>first?.classList.remove('page-enter'),1600);}
 loadPhotoUrls().then(()=>{if(tab==='body'&&bodyPanel==='photos')render();}).catch(err=>console.warn('Photos can be opened later:',err));
 // v3.23: on the APK, walk through permissions once, after any welcome screens.
 if(isNativeApp()&&!permissionSetupDone()){let tries=0;const t=window.setInterval(()=>{tries++;if(permissionSetupDone()){window.clearInterval(t);return;}const busy=document.querySelector('#recomp-first-run,#recomp-personal-journey,#recomp-daily-tasks-prompt,.basic-onboarding,.modal-shade,.nf-overlay,.perm-overlay');if(!busy&&state){window.clearInterval(t);openPermissionSetup({onDone:()=>refreshNativeStatus()});}else if(tries>300)window.clearInterval(t);},2000);}
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&tab==='settings'&&['connected','permissions'].includes(settingsPage))refreshNativeStatus();if(document.visibilityState==='visible')void quietHealthSync();});
 setTimeout(()=>void quietHealthSync(),2500);
 if(isNativeApp())refreshNativeStatus();
 // v3.28: pick up water and button taps from the home-screen widget.
 if(isNativeApp()){takeWidgetInput();try{const w=window.Capacitor?.Plugins?.RecompWidget;w?.addListener?.('widgetAction',()=>takeWidgetInput());w?.addListener?.('widgetWater',()=>{if(!document.hidden)takeWidgetInput();});}catch{}document.addEventListener('visibilitychange',()=>{if(!document.hidden)takeWidgetInput();});}
 // Quiet automatic backup on the APK, a few seconds after opening.
 window.setTimeout(()=>{runAutoBackup().catch(console.warn);},4000);
window.matchMedia?.('(prefers-color-scheme: dark)')?.addEventListener?.('change',()=>{if(themeChoice()==='system'){applyTheme();render();}});
if('serviceWorker' in navigator && location.protocol!=='file:' && !globalThis.Capacitor?.isNativePlatform?.()){
  const previouslyControlled=Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(previouslyControlled)showUpdateNotice();});
  navigator.serviceWorker.register('./sw.js').then(reg=>{
   if(reg.waiting && navigator.serviceWorker.controller)showUpdateNotice();
   reg.addEventListener('updatefound',()=>{
    const worker=reg.installing;
    worker?.addEventListener('statechange',()=>{
     if(worker.state==='installed' && navigator.serviceWorker.controller)showUpdateNotice();
    });
   });
   let lastChecked=Date.now();
   document.addEventListener('visibilitychange',()=>{
    if(!document.hidden && Date.now()-lastChecked>5*60*1000){
     lastChecked=Date.now();reg.update().catch(()=>{});
    }
   });
  }).catch(err=>console.warn('Offline install unavailable',err));
 }
try{if(new URLSearchParams(location.search).has('code')){await cloud.finishGoogleLogin();try{localStorage.setItem(FIRST_RUN_KEY,'google');}catch{}notify('Google Sign-In connected. Open Settings to back up your data.');render();}}catch(err){notify('Google Sign-In: '+err.message);}
 // Load Clerk identity if the app owner has configured it. No authentication
 // is ever required to access existing IndexedDB fitness records.
 if(isClerkLoginAvailable()){
  try{
   if(window.Capacitor?.isNativePlatform?.()){
    await restoreNativeClerkAccount();
   }else{
   const clerkClient=await loadClerk();
   // Keep the account display in sync and close the first-run welcome after
   // Clerk confirms authentication. This listener never modifies fitness data.
   clerkClient.addListener(({user})=>{
    if(user){
     try{localStorage.setItem(FIRST_RUN_KEY,'google');}catch{}
     document.getElementById('recomp-first-run')?.remove();
     queueMicrotask(()=>{maybeShowFitnessMode();maybeShowInitialDailyTargets();});
    }
    if((tab==='settings'||tab==='home') && !modal)render();
   },{skipInitialEmit:true});
   }
  }catch(e){console.warn('Optional Clerk sign-in unavailable:',e.message);}
 }
 // Guest-first welcome is only for genuinely new installations. Never interrupt
 // users who already have IndexedDB fitness records, even without a Google session.
 let firstRunChoice=false;
 try{firstRunChoice=Boolean(localStorage.getItem(FIRST_RUN_KEY));}catch{}
 const freshInstall=shouldOfferFirstRun({
  hasSavedState:hadSavedState,
  hasChoice:firstRunChoice,
  hasSession:Boolean(cloud.getSession()||getClerkAccount()),
  hasOAuthCallback:new URLSearchParams(location.search).has('code')
 });
 const startFirstRun=()=>{
 if(freshInstall){
  showFirstRunWelcome({
   googleEnabled:isClerkLoginAvailable(),
   developmentMode:isClerkDevelopmentMode(),
   onGuest:()=>{try{localStorage.setItem(FIRST_RUN_KEY,'guest');}catch{}queueMicrotask(()=>{maybeShowFitnessMode();maybeShowInitialDailyTargets();});},
   onRestore:async file=>{try{return Boolean(await importData(file));}catch(err){console.error(err);throw err;}},
   onGoogle:async()=>{
    if(!isClerkLoginAvailable())return 'Clerk sign-in is not configured yet. Continue without signing in for now.';
    await openClerkSignIn();
    // Native sign-in resumes from the Android callback after Chrome completes.
    try{localStorage.setItem(FIRST_RUN_KEY,'google');}catch{}
    // First-run overlay closes after onGoogle resolves, so schedule onboarding
    // on the next task (not a microtask that could run before overlay removal).
    setTimeout(()=>{maybeShowFitnessMode();maybeShowInitialDailyTargets();},0);
    render();
   }
  });
 }else{
  // Restore new-user choice after reloads; legacy users are already advanced.
  maybeShowFitnessMode();maybeShowBasicOnboarding();maybeShowInitialDailyTargets();
 }
 };
 // v3.27: on a fresh install of the APK, permissions come first, then the
 // welcome and questions. The website has no permissions, so it starts with the questions.
 if(freshInstall&&isNativeApp()&&!permissionSetupDone())openPermissionSetup({onDone:()=>{refreshNativeStatus();startFirstRun();}});
 else startFirstRun();
 // First-time users complete Daily Targets before seeing this planner.
 setTimeout(()=>maybeShowDailyTaskPrompt(),0);
 async function refreshNativeAccountAfterReturn(){
  if(!window.Capacitor?.isNativePlatform?.()||nativeAuthRefreshing||clerkSignInBusy)return;
  nativeAuthRefreshing=true;
  const before=getClerkAccount()?.id||null;
  try{
   await restoreNativeClerkAccount();
   if((getClerkAccount()?.id||null)!==before&&(tab==='settings'||tab==='home'))render();
  }catch(error){console.warn('Native account refresh unavailable:',error?.message);}
  finally{nativeAuthRefreshing=false;}
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){
  timerTick();void refreshNativeAccountAfterReturn();
  setTimeout(()=>maybeShowDailyTaskPrompt(),250);
 }});
 window.addEventListener('focus',()=>{void refreshNativeAccountAfterReturn();});
// Anime.js createTimer drives the 30fps UI countdown on native builds.
// If the optional animation bundle is absent on a static PWA, retain the
// previous half-second timer so workouts never depend on animations.
motionBundleReady().then(ready=>{
 if(ready)refreshMotionClock(Boolean(state.session),timerTick);
 else setInterval(timerTick,500);
});
setInterval(async()=>{if(!state.dirty||localStorage.getItem('recomp-auto-sync')!=='yes'||!navigator.onLine||!cloud.getSession())return;try{await pushCloud();}catch(e){console.warn('Auto-sync waiting:',e.message);}},60000);
}catch(err){console.error(err);document.body.innerHTML=`<div style="max-width:500px;margin:10vh auto;padding:25px"><h1>Unable to open Recomp</h1><p>${escapeHtml(err.message)}</p><p>Your locally stored data has not been cleared. Try reloading. If the problem continues, do not clear site data, as it may contain your only copy of your records.</p><button id="recomp-retry" type="button" style="padding:12px 24px;border-radius:12px;background:#75eac4;color:#09241c;font:inherit">Reload Recomp</button></div>`;document.getElementById('recomp-retry')?.addEventListener('click',()=>location.reload());}}
init();

// v3.30: swipe a food row left to reveal Delete (with Undo afterwards).
(()=>{
 let drag=null;
 const closeAll=except=>document.querySelectorAll('.swipe-row.open').forEach(r=>{if(r!==except){r.classList.remove('open');r.querySelector('.swipe-front').style.transform='';}});
 document.addEventListener('pointerdown',e=>{
  const front=e.target.closest?.('.swipe-front');
  if(!front){if(!e.target.closest?.('.swipe-delete'))closeAll();return;}
  closeAll(front.parentElement);
  drag={front,row:front.parentElement,x:e.clientX,y:e.clientY,base:front.parentElement.classList.contains('open')?-104:0,dx:0,active:false};
 },{passive:true});
 document.addEventListener('pointermove',e=>{
  if(!drag)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.active){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){drag=null;return;}if(Math.abs(dx)<8)return;drag.active=true;drag.front.style.transition='none';}
  drag.dx=Math.max(-130,Math.min(0,drag.base+dx));
  drag.front.style.transform=`translateX(${drag.dx}px)`;
 },{passive:true});
 const end=()=>{
  if(!drag)return;const {front,row,active,dx}=drag;drag=null;
  if(!active)return;
  front.style.transition='';
  const open=dx<-52;row.classList.toggle('open',open);front.style.transform=open?'translateX(-104px)':'';
  if(open)row.querySelector('.swipe-delete')?.removeAttribute('tabindex');
 };
 document.addEventListener('pointerup',end,{passive:true});
 document.addEventListener('pointercancel',end,{passive:true});
})();

// v3.30: compact floating button while scrolling down.
(()=>{let lastY=0,ticking=false;
 addEventListener('scroll',()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{const y=scrollY;if(Math.abs(y-lastY)>6){document.body.classList.toggle('fab-compact',y>lastY&&y>80);lastY=y;}ticking=false;});},{passive:true});
})();

// v3.31: drag to reorder in Customise Home.
enableHomeDrag(async order=>{state.preferences=state.preferences||{};state.preferences.homeLayout=setHomeOrder(state.preferences.homeLayout,order);await persist();render();});

// v3.31: drag the moon and sun on the Sleep card. The card already shows the
// new times, so this only saves them.
enableSleepDial(async plan=>{state.sleepPlan=cleanPlan(plan);await persist();});
