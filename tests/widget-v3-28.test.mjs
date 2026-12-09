import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('the widget layout has the new look and the three buttons',()=>{
 const xml=read('android-widget/res/layout/recomp_widget_today.xml');
 for(const id of ['widget_kicker','widget_title','widget_subtitle','widget_steps','widget_kcal','widget_kcal_label','widget_protein','widget_protein_goal','widget_btn_start','widget_btn_food','widget_btn_water','widget_water','widget_water_bar'])assert.match(xml,new RegExp(`@\\+id/${id}"`),id);
 assert.doesNotMatch(xml,/#88F9C0"[^>]*RECOMP/,'no old green label');
 assert.match(read('android-widget/res/drawable/recomp_widget_bg.xml'),/android:type="radial"/,'purple glow');
 for(const c of ['steps','kcal','protein','water'])assert.ok(read(`android-widget/res/drawable/recomp_widget_progress_${c}.xml`).includes('@android:id/progress'),c);
});

test('the water button uses the app setting, saves taps, and the app takes them in',()=>{
 const kt=read('android-health-connect/RecompWidget.kt');
 assert.match(kt,/optInt\("waterStep", 250\)/);
 assert.match(kt,/"\+%,d ml"\.format\(step\)/,'label follows the setting');
 assert.match(kt,/pendingWater/);assert.match(kt,/fun takePendingWater/);assert.match(kt,/fun takeAction/);
 assert.match(kt,/"start-workout"/);assert.match(kt,/"log-food"/);
 const app=read('app.js');
 assert.match(app,/waterStep:Math\.round\(n\(state\.waterDefault,250\)\|\|250\)/);
 assert.match(app,/async function takeWidgetInput\(\)/);
 assert.match(app,/source:'widget'/);
 assert.match(app,/if\(action==='log-food'\)\{launchNutrition\('search'/);
 assert.match(app,/const plan=visiblePlans\(\)\[0\];/,'Start opens the same plan as Up next');
});

test('the widget leads with the plan that is up next',()=>{
 const app=read('app.js');
 const snap=app.slice(app.indexOf('function widgetSnapshot(){'),app.indexOf('function publishWidget(){'));
 assert.match(snap,/kicker:'TODAY · UP NEXT',title:p\.name/);
 assert.match(snap,/planMethod\(p\),lastDoneText\(p,state\.workoutHistory\)/);
 assert.match(snap,/kicker:'WORKOUT IN PROGRESS'/);
 assert.match(read('android-widget/res/xml/recomp_widget_today_info.xml'),/targetCellHeight="3"/);
});
