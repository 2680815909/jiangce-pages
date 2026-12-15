// 剧本资料对照 https://junshipt.cn/ 与国服图鉴。flags 只记录明示启用的机制。
const chapters=[
 ['通用对战','保留各队兵书赛季和面板，不套用剧本规则。'],
 ['S1 初始赛季','关闭兵书，配将推荐按 S1 武将筛选。'],
 ['S2 赛季','开放前两格兵书，推荐过滤后续赛季武将。'],
 ['S3 赛季','沿用常规兵书，推荐过滤 PK 武将。'],
 ['群雄割据','兵种宝物可提至 S。选择对应持有者，按当前兵种计。'],
 ['天下争锋','同盟秘策与势力对抗。按战前面板填写属性或士气影响。'],
 ['英雄露颖','同盟与侠客军。战略目标不改变单挑，按战前面板录入。'],
 ['赤壁之战','水战、火攻。船只与火攻带来的战前损兵请填写在武将兵力中。'],
 ['军争地利','地形指令和军阵。地形增益按面板录入，不模拟地图蔓延。'],
 ['兴师伐乱','登庸令可按武将更改阵营。地图计略以入场兵力为准。'],
 ['北定中原','个性系统。将已生效的属性和伤害变化填入修正栏。'],
 ['官渡之战','战械与登庸令。可改阵营，战械按实际面板录入。'],
 ['王师秉节','信符。按套装提供的属性、发动率或限时效果录入。'],
 ['英雄集结','赛季商店六选二，限制同队商店战法种类。'],
 ['兵战四时','冰面通行与四季变化按入场士气、兵力处理，不额外加分。'],
 ['襄樊之战','出身特技按实际数值录入。可指定生效武将与回合。'],
 ['云起龙襄','拜师用老师为模板，设置徒弟的阵营、加点及适性。'],
 ['天师举义','阵营拓印分组各限一种。可给符合条件的核心武将设置全 S。'],
 ['陈仓之战','登庸令与军令台。弓兵使用精·锋矢阵请核对解锁情况。'],
 ['潼关之战','势力、异族兵种按额外属性和攻防修正折算。'],
 ['奇门八阵','观星台、战备特技。按卦意填写限时加成。'],
 ['乱世烽烟','国策和武将强化按面板输入，文书阁四种拓印限选一。'],
 ['兖州之战','武将增强及兵书宝物，填入指定武将修正。'],
 ['定军山之战','旗令与旗阵按面板填写，两组转战法各选一。'],
 ['霸王讨逆','治军强化手填，六种拓印中限选两种。'],
 ['长安之乱','治军专属拓印限制携带者，常规四种拓印限选一种。'],
 ['英雄命世','都尉以老师为模板用红度和天赋加点折算，商店六选二。'],
 ['汉焰长明','可设两名全 S 并开启两汉协力，四种拓印限选一。'],
 ['九州兵兴','每队限一项治军战法，历练属性按面板输入。'],
 ['争洛阳','每队可启用一位治军武将。支持部分治军特技，军议手动录入。'],
 ['龙舆争衡','队内有推演战法时请勾选将星。含四种适性、主动率与协力。'],
 ['其他剧本','填入实际面板增量，按指定对象和回合结算。']
]
const seals={
 13:[[2,'势不可挡 拓·南蛮渠魁 拓·校胜帷幄 拓·虎痴 长蛇阵 拓·鸱苕凤姿']],
 17:[[1,'拓·太平道法 拓·夺魂挟魄 拓·暂避其锋 拓·草船借箭'],[1,'拓·刮骨疗毒 拓·士别三日 拓·威谋靡亢 拓·锋矢阵']],
 21:[[1,'拓·士别三日 拓·锋矢阵 拓·刮骨疗毒 拓·草船借箭']],
 23:[[1,'转·众志成城 转·刮骨疗毒 转·夺魂挟魄 转·非攻制胜'],[1,'转·抚辑军民 转·暂避其锋 转·横扫千军 转·用武通神']],
 24:[[2,'拓·刮骨疗毒 拓·夺魂挟魄 拓·济贫好施 拓·监统震军 拓·草船借箭 拓·镇扼防拒']],
 25:[[1,'拓·刮骨疗毒 拓·草船借箭 拓·士别三日 拓·锋矢阵']],
 26:[[2,'拓·刮骨疗毒 拓·士别三日 拓·以寡敌众 拓·疾风骤雨 精·鱼鳞阵 精·锋矢阵']],
 27:[[2,'衡轭阵 转·形一阵 转·威震华夏 拓·聚石成金 拓·镇扼防拒 转·狮子奋迅'],[1,'拓·刮骨疗毒 拓·夺魂挟魄 拓·草船借箭 拓·众志成城']],
 29:[[2,'转·非攻制胜 转·用武通神 拓·蓄势待发 拓·勠力同心 拓·镇扼防拒 精·锋矢阵']]
}
const specialOwners={25:{'精·锋矢阵':'鲁肃','拓·草船借箭':'SP皇甫嵩','拓·以寡敌众':'SP黄忠','拓·当锋摧决':'贾诩'},29:{'拓·夺魂挟魄':'SP郭嘉','拓·草船借箭':'SP吕蒙','拓·刮骨疗毒':'左慈','拓·鱼鳞阵':'马岱'}}
const marshal={
 张飞:['勤学苦练','万军取将','义薄云天'],姜维:['勤学苦练','易帜更弦','承志扬旌'],SP吕蒙:['勤学苦练','东吴栋梁'],SP郭嘉:['勤学苦练','遗计平辽'],司马懿:['勤学苦练','避其锋芒','权谋共济'],左慈:['气定神闲','呼风唤雨'],王异:['勤学苦练','攻心为上','巾帼奇谋'],马岱:['勤学苦练','久经沙场','统军持重']
}
const traits={勤学苦练:'全兵种 S',万军取将:'替代燕人咆哮，禁普攻，倒戈 20%，每回合约 70% 对全体兵刃 104%',义薄云天:'缘分激活时第 3 回合全队抵御两次',易帜更弦:'转魏，武力智力取较高值',承志扬旌:'缘分激活时全队武力 +10%',东吴栋梁:'缘分激活时全队主动率 +3 百分点',遗计平辽:'缘分激活时全队受普攻伤害 −25%',避其锋芒:'缘分激活时全队统率 +10%',权谋共济:'前四回合向友军提供自身四维的 8%，第 5 回合改为从友军获取',气定神闲:'四维 +6%，另需统御 +2',呼风唤雨:'缘分激活时第 3 回合起敌全体沙暴 20%',攻心为上:'攻心 +10%',巾帼奇谋:'智力 +5%，另需统御 +1',久经沙场:'被克制时减伤 5%',统军持重:'统率 +3%'}
const longStars=[['王异','王元姬','司马懿'],['张春华','关兴','SP关羽'],['程普','SP郭嘉','周泰'],['鲁肃','姜维','许攸']]
const chapterId=t=>t.field?.id||0
const fieldName=t=>t.field?.alias||chapters[chapterId(t)][0]
const knows=(t,h,k)=>chapterId(t)===29&&t.field.owner===h.n&&t.field.perks?.includes(k)
const teamPerk=(t,k)=>chapterId(t)===29&&t.m.some(h=>knows(t,h,k))
const hasStars=t=>chapterId(t)===30&&t.field.star
const starIndex=(t,h)=>hasStars(t)?longStars.findIndex(g=>g.includes(h.n)):-1
function fieldApt(t,h,u,raw){
 const q=t.field
 if(!q)return raw
 if(q.s?.includes(h.n)||knows(t,h,'勤学苦练'))return 'S'
 if(starIndex(t,h)===u)return grades[Math.min(3,grades.indexOf(raw)+1)]
 return raw
}
function fieldCamp(t,h){return knows(t,h,'易帜更弦')?'魏':t.field?.camps?.[h.n]||h.f}
function fieldUnity(t){
 const f=t.m.map(h=>fieldCamp(t,h))
 return new Set(f).size===1||chapterId(t)===27&&t.field.han&&f.filter(x=>x==='汉').length>=2||hasStars(t)&&t.m.some(h=>['SP荀彧','SP朱儁','SP曹真'].includes(h.n))&&new Set(f).size===2
}
function applies(t,h){return t.field&&(!t.field.target||h.n===t.field.target)}
function fieldStats(t,h,v){
 if(!t.field)return v
 let g=starIndex(t,h)
 v=v.map((n,i)=>{
  if(applies(t,h))n+=t.field.attr?.[i]||0
  if(g===[3,1,2,0][i])n+=20
  if(knows(t,h,'气定神闲'))n*=1.06
  if(i===2&&knows(t,h,'巾帼奇谋'))n*=1.05
  if(i===1&&knows(t,h,'统军持重'))n*=1.03
  if(t.bond&&bond(t)&&teamPerk(t,['承志扬旌','避其锋芒'][i]))n*=1.1
  return Math.round(n*10)/10
 })
 if(knows(t,h,'易帜更弦'))v[0]=v[2]=Math.max(v[0],v[2])
 return v
}
function fieldErrors(t){
 let id=chapterId(t),a=t.m.flatMap(h=>h.sk.filter((s,k)=>s&&!h.custom[k])),errors=[]
 if(id===28&&a.filter(n=>n.startsWith('治·')).length>1)errors.push('九州兵兴每队限一项治军战法')
 for(const [max,list] of seals[id]||[])if(a.filter(n=>list.split(' ').includes(n)).length>max)errors.push(chapters[id][0]+'该组最多选 '+max+' 项')
 for(const h of t.m)for(const n of h.sk){
  let owner=specialOwners[id]?.[n]
  if(typeof owner==='string'&&owner!==h.n)errors.push(n+' 限 '+owner)
 }
 if(new Set(a.map(n=>n.replace(/^[拓治转精]·/,''))).size<a.length)errors.push('同队不可重复装备同源战法')
 return errors
}
function inEra(t,h){const i=chapterId(t);return !i||i>3||['S1','S2','S3'].slice(0,i).includes(HERO_META[h.n].season)}
function attachField(t,field){
 if(t.oldBooks){
  t.phase=t.oldBooks.phase
  t.m.forEach(h=>{if(t.oldBooks.saved[h.n])h.book=t.oldBooks.saved[h.n]})
  delete t.oldBooks
 }
 if(!field?.id){delete t.field;return t}
 t.field=structuredField(field)
 if(field.id<=3){t.oldBooks={phase:t.phase,saved:Object.fromEntries(t.m.map(h=>[h.n,h.book]))};t.phase='S'+field.id;fixTeam(t)}
 return t
}
function structuredField(q){return JSON.parse(JSON.stringify(q))}
function battleNames(t,h){let v=skillnames(h);if(knows(t,h,'万军取将'))v[0]='万军取将';return v}
