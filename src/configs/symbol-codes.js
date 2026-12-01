/* ============================================================
   判错码表（与《方程式配平与判错》项目共用同一份数据）
   本文件是唯一来源：另一端应以同名字段读取，不得另立码表（A1'）。
   交付时另附一份等价的 symbol-codes.json 供对方导入。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  CV.SYMBOL_CODES = [
    { code:'E01', name:'元素不守恒',     priority:1, sev:'fatal', hint:'两侧同种元素的原子数不相等' },
    { code:'E02', name:'电荷不守恒',     priority:2, sev:'fatal', hint:'两侧电荷代数和不等' },
    { code:'E04', name:'拆分错误',       priority:3, sev:'major', hint:'该拆的没拆，或不该拆的拆了' },
    { code:'E05', name:'漏删旁观离子',   priority:4, sev:'major', hint:'离子方程式中不应出现未参与反应的离子' },
    { code:'E03', name:'系数非最简',     priority:5, sev:'minor', hint:'各系数存在大于 1 的公约数' },
    { code:'E12', name:'电子不守恒',     priority:6, sev:'major', hint:'得失电子总数不相等' },
    { code:'E06', name:'相态符号缺失或错', priority:7, sev:'minor', hint:'需要标注 (s)(l)(g)(aq) 或 ↑↓' },
    { code:'E07', name:'条件缺失',       priority:8, sev:'minor', hint:'缺少反应条件（点燃、高温、催化剂等）' },
    { code:'E08', name:'可逆号误用',     priority:9, sev:'minor', hint:'该用 ⇌ 时用了 =，或相反' },
    { code:'E09', name:'物质错误',       priority:10, sev:'fatal', hint:'反应物或生成物写错' },
    { code:'E10', name:'电荷符号写错',   priority:11, sev:'major', hint:'离子所带电荷的正负或数值不对' },
    { code:'E11', name:'声称配平实则未配', priority:12, sev:'major', hint:'系数看似调整过但仍不守恒' },
    { code:'E13', name:'多解',           priority:13, sev:'minor', hint:'该写法存在多种合理解释' }
  ];
  CV.codeInfo = function(code){
    for(var i = 0; i < CV.SYMBOL_CODES.length; i++){
      if(CV.SYMBOL_CODES[i].code === code) return CV.SYMBOL_CODES[i];
    }
    return null;
  };
})();
