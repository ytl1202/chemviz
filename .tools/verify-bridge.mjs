
/* 双线桥版式推算（不依赖浏览器）：
   卡片 padding 14/16，head 16px + margin 56，eq 24px，caption margin 60 + 17px
   上线：从 eq 上沿 -6 出发，弧顶 -26，标注基线上移 8
   下线：从 eq 下沿 +6 出发，弧顶 +26，标注基线下移 16          */
const padTop = 14, padBot = 16;
const headH = 17, headGap = 56;
const eqH = 24;
const capGap = 60, capH = 17;

const headTop = padTop, headBot = headTop + headH;
const eqTop = headBot + headGap, eqBot = eqTop + eqH;
const capTop = eqBot + capGap, capBot = capTop + capH;

const upStart = eqTop - 6, upBulge = 26, upApex = upStart - upBulge;
const upLabelBase = upApex - 8, upLabelTop = upLabelBase - 9;   /* 12px 字高约 9px */
const downStart = eqBot + 6, downBulge = 26, downApex = downStart + downBulge;
const downLabelBase = downApex + 16, downLabelBot = downLabelBase + 3;

const fails = [];
if(upLabelTop < headBot + 2) fails.push('上线标注压住标题：' + upLabelTop + ' < ' + (headBot + 2));
if(downLabelBot > capTop - 2) fails.push('下线标注压住化合价说明：' + downLabelBot + ' > ' + (capTop - 2));
if(upApex < headBot) fails.push('上线弧顶越过标题');
if(downApex > capTop) fails.push('下线弧顶越过说明文字');
console.log('卡片高度推算：' + (capBot + padBot) + 'px');
console.log('标题 ' + headTop + '–' + headBot + '｜上行标注 ' + upLabelTop + '–' + upLabelBase +
  '｜方程 ' + eqTop + '–' + eqBot + '｜下行标注 ' + downLabelBase + '–' + downLabelBot +
  '｜说明 ' + capTop + '–' + capBot);
if(fails.length){ fails.forEach(f => console.log('✗ ' + f)); process.exitCode = 1; }
else console.log('版式自检通过：三条文字带与两条引线互不重叠');
