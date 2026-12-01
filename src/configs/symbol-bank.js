/* ============================================================
   题型库：12 类 × (1 正 + 1 错) = 24 条样例（A7'）
   每条绑定既有目录章节 id（A3'），不发明编号。
   ============================================================ */
(function(){
  var CV = window.CV = window.CV || {};
  CV.symbolBank = [
    /* 1 离子反应 */
    { id:'s01-ion-ok', type:'离子反应', chapterId:'bx1-1-2',
      prompt:'写出 BaCl₂ 溶液与 Na₂SO₄ 溶液反应的离子方程式',
      answer:'Ba²⁺ + SO₄²⁻ = BaSO₄↓', ion:true },
    { id:'s02-ion-bad', type:'离子反应', chapterId:'bx1-1-2',
      prompt:'写出 BaCl₂ 溶液与 Na₂SO₄ 溶液反应的离子方程式',
      answer:'Ba²⁺ + SO₄²⁻ = BaSO₄↓', ion:true,
      wrong:'Ba²⁺ + SO₄²⁻ + 2Cl⁻ + 2Na⁺ = BaSO₄↓ + 2Na⁺ + 2Cl⁻', expect:'E05' },
    /* 2 氧化还原半反应 */
    { id:'s03-redox-ok', type:'氧化还原半反应', chapterId:'bx1-1-3',
      prompt:'酸性条件下写出 MnO₄⁻ 被还原为 Mn²⁺ 的半反应',
      answer:'MnO₄⁻ + 8H⁺ + 5e⁻ = Mn²⁺ + 4H₂O', ion:true },
    { id:'s04-redox-bad', type:'氧化还原半反应', chapterId:'bx1-1-3',
      prompt:'酸性条件下写出 MnO₄⁻ 被还原为 Mn²⁺ 的半反应',
      answer:'MnO₄⁻ + 8H⁺ + 5e⁻ = Mn²⁺ + 4H₂O', ion:true,
      wrong:'MnO₄⁻ + 8H⁺ + 4e⁻ = Mn²⁺ + 4H₂O', expect:'E02' },
    /* 3 盐类水解 */
    { id:'s05-hydro-ok', type:'盐类水解', chapterId:'xb1-3-3',
      prompt:'写出 CH₃COONa 水解的离子方程式',
      answer:'CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻', ion:true },
    { id:'s06-hydro-bad', type:'盐类水解', chapterId:'xb1-3-3',
      prompt:'写出 CH₃COONa 水解的离子方程式',
      answer:'CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻', ion:true,
      wrong:'CH₃COO⁻ + H₂O = CH₃COOH + OH⁻', expect:'E08' },
    /* 4 沉淀溶解平衡 */
    { id:'s07-ksp-ok', type:'沉淀溶解平衡', chapterId:'xb1-3-4',
      prompt:'写出 AgCl 的溶解平衡方程式',
      answer:'AgCl(s) ⇌ Ag⁺(aq) + Cl⁻(aq)', ion:true },
    { id:'s08-ksp-bad', type:'沉淀溶解平衡', chapterId:'xb1-3-4',
      prompt:'写出 AgCl 的溶解平衡方程式',
      answer:'AgCl(s) ⇌ Ag⁺(aq) + Cl⁻(aq)', ion:true,
      wrong:'AgCl ⇌ Ag⁺ + Cl⁻', expect:'E06' },
    /* 5 酯化 */
    { id:'s09-ester-ok', type:'酯化', chapterId:'xb3-3-4',
      prompt:'写出乙酸与乙醇酯化的化学方程式',
      answer:'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O', cond:'浓硫酸、Δ' },
    { id:'s10-ester-bad', type:'酯化', chapterId:'xb3-3-4',
      prompt:'写出乙酸与乙醇酯化的化学方程式',
      answer:'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O', cond:'浓硫酸、Δ',
      wrong:'CH₃COOH + C₂H₅OH = CH₃COOC₂H₅ + H₂O', expect:'E08' },
    /* 6 燃烧 */
    { id:'s11-burn-ok', type:'燃烧', chapterId:'bx2-7-1',
      prompt:'写出甲烷完全燃烧的化学方程式',
      answer:'CH₄ + 2O₂ → CO₂ + 2H₂O', cond:'点燃' },
    { id:'s12-burn-bad', type:'燃烧', chapterId:'bx2-7-1',
      prompt:'写出甲烷完全燃烧的化学方程式',
      answer:'CH₄ + 2O₂ → CO₂ + 2H₂O', cond:'点燃',
      wrong:'CH₄ + O₂ → CO₂ + H₂O', expect:'E01' },
    /* 7 酸碱中和 */
    { id:'s13-neut-ok', type:'酸碱中和', chapterId:'bx1-1-2',
      prompt:'写出盐酸与氢氧化钠溶液反应的离子方程式',
      answer:'H⁺ + OH⁻ = H₂O', ion:true },
    { id:'s14-neut-bad', type:'酸碱中和', chapterId:'bx1-1-2',
      prompt:'写出盐酸与氢氧化钠溶液反应的离子方程式',
      answer:'H⁺ + OH⁻ = H₂O', ion:true,
      wrong:'H⁺ + Cl⁻ + Na⁺ + OH⁻ = H₂O + NaCl', expect:'E05' },
    /* 8 气体制备 */
    { id:'s15-gas-ok', type:'气体制备', chapterId:'bx1-2-2',
      prompt:'写出实验室用 MnO₂ 与浓盐酸制取氯气的化学方程式',
      answer:'MnO₂ + 4HCl(浓) → MnCl₂ + Cl₂↑ + 2H₂O', cond:'Δ' },
    { id:'s16-gas-bad', type:'气体制备', chapterId:'bx1-2-2',
      prompt:'写出实验室用 MnO₂ 与浓盐酸制取氯气的化学方程式',
      answer:'MnO₂ + 4HCl(浓) → MnCl₂ + Cl₂↑ + 2H₂O', cond:'Δ',
      wrong:'MnO₂ + 4HCl → MnCl₂ + Cl₂ + 2H₂O', expect:'E06' },
    /* 9 电解 */
    { id:'s17-elec-ok', type:'电解', chapterId:'xb1-4-2',
      prompt:'写出电解饱和食盐水的离子方程式',
      answer:'2Cl⁻ + 2H₂O = 2OH⁻ + H₂↑ + Cl₂↑', ion:true },
    { id:'s18-elec-bad', type:'电解', chapterId:'xb1-4-2',
      prompt:'写出电解饱和食盐水的离子方程式',
      answer:'2Cl⁻ + 2H₂O = 2OH⁻ + H₂↑ + Cl₂↑', ion:true,
      wrong:'2Cl⁻ + 2H₂O = 2OH⁻ + H₂ + Cl₂', expect:'E06' },
    /* 10 原电池 */
    { id:'s19-cell-ok', type:'原电池', chapterId:'xb1-4-1',
      prompt:'写出锌铜原电池（稀硫酸）正极的电极反应式',
      answer:'2H⁺ + 2e⁻ = H₂↑', ion:true },
    { id:'s20-cell-bad', type:'原电池', chapterId:'xb1-4-1',
      prompt:'写出锌铜原电池（稀硫酸）正极的电极反应式',
      answer:'2H⁺ + 2e⁻ = H₂↑', ion:true,
      wrong:'2H⁺ - 2e⁻ = H₂↑', expect:'E02' },
    /* 11 配合物形成 */
    { id:'s21-comp-ok', type:'配合物形成', chapterId:'xb2-3-4',
      prompt:'写出 Cu²⁺ 与过量氨水生成深蓝色溶液的离子方程式',
      answer:'Cu²⁺ + 4NH₃ = [Cu(NH₃)₄]²⁺', ion:true },
    { id:'s22-comp-bad', type:'配合物形成', chapterId:'xb2-3-4',
      prompt:'写出 Cu²⁺ 与过量氨水生成深蓝色溶液的离子方程式',
      answer:'Cu²⁺ + 4NH₃ = [Cu(NH₃)₄]²⁺', ion:true,
      wrong:'Cu²⁺ + 4NH₃ = [Cu(NH₃)₄]⁺', expect:'E02' },
    /* 12 加聚与缩聚 */
    { id:'s23-poly-ok', type:'加聚与缩聚', chapterId:'xb3-5-1',
      prompt:'写出乙烯加聚的化学方程式',
      answer:'n CH₂=CH₂ → [-CH₂-CH₂-]n', cond:'催化剂' },
    { id:'s24-poly-bad', type:'加聚与缩聚', chapterId:'xb3-5-1',
      prompt:'写出乙烯加聚的化学方程式',
      answer:'n CH₂=CH₂ → [-CH₂-CH₂-]n', cond:'催化剂',
      wrong:'CH₂=CH₂ → [-CH₂-CH₂-]n', expect:'E01' }
  ];
})();