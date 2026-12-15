/**
 * 裝甲典藏館 — 國際主力戰車機體與材質檔案資料庫 (Pure JavaScript)
 * 收錄全球 12 款現役主力戰車、6 大造型輪廓流派、6 種核心裝甲材質樣本。
 */
(function (global) {
  'use strict';

  var SILHOUETTES = [
    {
      id: 'arrowhead-wedge',
      code: 'SIL-01',
      name: '楔形箭頭砲塔輪廓',
      enName: 'Arrowhead Wedge Turret Silhouette',
      proportion: '砲塔前緣尖銳雙斜面 · 高度 2.30–2.64 m',
      ballisticTrait: '空心楔形間隔減能與偏轉長桿穿甲彈',
      aestheticNote:
        '以德系豹 2A5 以後的「箭頭形」附加裝甲為美學典範，立面呈現銳利的前伸三角形折線。這種雕塑般的幾何語彙不僅縮減正面投影面積，更讓高速穿甲彈在觸及主裝甲前先經歷非對稱剪切偏轉。',
      tailoringFeatures: {
        turretCut: '前伸楔形雙斜切面、大型尾艙配重',
        hullProfile: '平整長軸車體、強化首上傾斜角',
        visualSignature: '冷峻建築銳角、高度幾何對稱',
        representativeRegion: '中歐、北歐與日本'
      },
      svgBlueprint:
        '<svg viewBox="0 0 460 170" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="楔形箭頭砲塔輪廓側視線稿">' +
        '<line x1="20" y1="142" x2="440" y2="142" stroke="#C2BAB0" stroke-width="1" stroke-dasharray="4 4"/>' +
        '<rect x="64" y="102" width="248" height="34" rx="14" stroke="#2B362C" stroke-width="1.6"/>' +
        '<circle cx="94" cy="122" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="126" cy="122" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="158" cy="122" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="190" cy="122" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="222" cy="122" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="254" cy="122" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="284" cy="122" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<path d="M56 102 L82 86 L296 86 L328 102 Z" stroke="#181715" stroke-width="1.6" fill="#EFECE5"/>' +
        '<path d="M88 86 L96 52 L228 52 L284 68 L266 86 Z" stroke="#181715" stroke-width="1.8" fill="#FFFFFF"/>' +
        '<path d="M228 52 L284 68 L266 86" stroke="#8E3B23" stroke-width="2"/>' +
        '<line x1="274" y1="65" x2="432" y2="62" stroke="#181715" stroke-width="4.2" stroke-linecap="round"/>' +
        '<rect x="330" y="59" width="28" height="8" fill="#EFECE5" stroke="#181715" stroke-width="1.2"/>' +
        '<rect x="150" y="42" width="22" height="10" stroke="#726C64" stroke-width="1.2"/>' +
        '</svg>'
    },
    {
      id: 'low-slung-faceted',
      code: 'SIL-02',
      name: '寬幅低矮斜面輪廓',
      enName: 'Low-Slung Faceted Silhouette',
      proportion: '寬車身低重心 · 砲塔寬幅扁平剪裁',
      ballisticTrait: '大傾角厚層複合裝甲與獨立洩壓尾艙',
      aestheticNote:
        '以美系艾布蘭戰車為核心代表，整體輪廓猶如緊貼地面的寬肩建築量體。寬闊的車體與修長尾艙形成強烈的水平延展感，配合幾乎貼平地平線的車首大傾角，將高密度防護集中於正面扇區。',
      tailoringFeatures: {
        turretCut: '寬面大斜面砲頰、長尾艙防爆洩壓板',
        hullProfile: '超寬履帶基距、極大角度車首斜板',
        visualSignature: '低伏壓迫感、強烈水平量體比例',
        representativeRegion: '北美與西亞'
      },
      svgBlueprint:
        '<svg viewBox="0 0 460 170" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="寬幅低矮斜面輪廓側視線稿">' +
        '<line x1="20" y1="142" x2="440" y2="142" stroke="#C2BAB0" stroke-width="1" stroke-dasharray="4 4"/>' +
        '<rect x="52" y="106" width="268" height="30" rx="12" stroke="#2B362C" stroke-width="1.6"/>' +
        '<circle cx="84" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="118" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="152" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="186" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="220" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="254" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="288" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<path d="M46 106 L74 90 L282 90 L336 106 Z" stroke="#181715" stroke-width="1.6" fill="#EFECE5"/>' +
        '<path d="M68 90 L76 60 L234 58 L272 78 L266 90 Z" stroke="#181715" stroke-width="1.8" fill="#FFFFFF"/>' +
        '<path d="M234 58 L272 78" stroke="#8E3B23" stroke-width="2"/>' +
        '<line x1="262" y1="70" x2="430" y2="68" stroke="#181715" stroke-width="4.2" stroke-linecap="round"/>' +
        '<rect x="322" y="65" width="26" height="7" fill="#EFECE5" stroke="#181715" stroke-width="1.2"/>' +
        '</svg>'
    },
    {
      id: 'modular-angular-box',
      code: 'SIL-03',
      name: '模組化複合方角輪廓',
      enName: 'Modular Angular Box Silhouette',
      proportion: '緊湊三員砲塔 · 可抽換箱式裝甲模組',
      ballisticTrait: '自動裝彈機縮減內部容積、模組化戰損快換',
      aestheticNote:
        '法系勒克萊爾與韓系 K2 黑豹展現了極具現代工業設計感的「建築積木」剪裁。由於導入尾艙自動裝彈機並減去裝填手席位，砲塔與車體得以前後收緊，外層包裹線條俐落的可拆卸裝甲箱。',
      tailoringFeatures: {
        turretCut: '俐落垂直與微斜模組方箱、修長尾艙彈匣',
        hullProfile: '高效率短車體、可調液氣壓懸吊姿態',
        visualSignature: '極簡結構切面、現代建築模組語彙',
        representativeRegion: '西歐、南歐與東亞'
      },
      svgBlueprint:
        '<svg viewBox="0 0 460 170" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="模組化複合方角輪廓側視線稿">' +
        '<line x1="20" y1="142" x2="440" y2="142" stroke="#C2BAB0" stroke-width="1" stroke-dasharray="4 4"/>' +
        '<rect x="74" y="102" width="226" height="34" rx="13" stroke="#2B362C" stroke-width="1.6"/>' +
        '<circle cx="104" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="140" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="176" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="212" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="248" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="280" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<path d="M68 102 L86 84 L288 84 L314 102 Z" stroke="#181715" stroke-width="1.6" fill="#EFECE5"/>' +
        '<path d="M90 84 L90 52 L248 52 L262 64 L262 84 Z" stroke="#181715" stroke-width="1.8" fill="#FFFFFF"/>' +
        '<line x1="156" y1="52" x2="156" y2="84" stroke="#8E3B23" stroke-width="1.5" stroke-dasharray="3 2"/>' +
        '<line x1="212" y1="52" x2="212" y2="84" stroke="#8E3B23" stroke-width="1.5" stroke-dasharray="3 2"/>' +
        '<line x1="262" y1="65" x2="434" y2="62" stroke="#181715" stroke-width="4.2" stroke-linecap="round"/>' +
        '<rect x="196" y="38" width="20" height="14" stroke="#726C64" stroke-width="1.2"/>' +
        '</svg>'
    },
    {
      id: 'front-engine-sloped',
      code: 'SIL-04',
      name: '前置動力防禦輪廓',
      enName: 'Front-Engine Sloped Bastion Silhouette',
      proportion: '動力艙前置 · 後置尖銳貝殼型砲塔',
      ballisticTrait: '引擎本體化作最終防護層與車尾步兵艙門',
      aestheticNote:
        '以色列梅卡瓦獨創的異端美學：將沉重引擎置於車首，把砲塔大幅後移，塑造出如刀刃般修長前伸的楔形鼻部與宛如貝殼層疊的砲塔裙甲。一切線條皆服膺乘員生還率至上的設計哲學。',
      tailoringFeatures: {
        turretCut: '後置銳角貝殼式裝甲包覆、低矮雙面斜坡',
        hullProfile: '長鼻前置動力艙、車尾雙開乘員撤離門',
        visualSignature: '刀鋒前伸比例、雕塑感非對稱重心',
        representativeRegion: '中東（以色列）'
      },
      svgBlueprint:
        '<svg viewBox="0 0 460 170" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="前置動力防禦輪廓側視線稿">' +
        '<line x1="20" y1="142" x2="440" y2="142" stroke="#C2BAB0" stroke-width="1" stroke-dasharray="4 4"/>' +
        '<rect x="64" y="102" width="256" height="34" rx="13" stroke="#2B362C" stroke-width="1.6"/>' +
        '<circle cx="96" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="134" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="172" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="210" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="248" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="286" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<path d="M58 102 L64 78 L254 80 L334 102 Z" stroke="#181715" stroke-width="1.6" fill="#EFECE5"/>' +
        '<path d="M72 80 L108 50 L214 54 L268 74 L242 82 Z" stroke="#181715" stroke-width="1.8" fill="#FFFFFF"/>' +
        '<path d="M254 80 L334 102" stroke="#8E3B23" stroke-width="2"/>' +
        '<line x1="248" y1="64" x2="432" y2="61" stroke="#181715" stroke-width="4.2" stroke-linecap="round"/>' +
        '</svg>'
    },
    {
      id: 'compact-low-profile',
      code: 'SIL-05',
      name: '低姿態緊湊複合輪廓',
      enName: 'Compact Low-Profile Silhouette',
      proportion: '極致低車高 2.20 m · 轉盤自動裝彈',
      ballisticTrait: '低矮正面輪廓搭配重疊楔形反應裝甲外掛',
      aestheticNote:
        '承襲歐亞重裝傳統並融入現代焊接砲塔，透過車體底盤轉盤式自動裝彈機大幅壓縮車高。外層覆以魚鱗般緊密排列的反應裝甲模組，呈現貼地潛行、緻密無縫的機械肌理。',
      tailoringFeatures: {
        turretCut: '低矮焊接砲塔、外掛重疊楔形反應裝甲塊',
        hullProfile: '緊湊短車長、極低正面受彈投影',
        visualSignature: '貼地伏擊姿態、層疊甲片立體織紋',
        representativeRegion: '歐亞與東亞'
      },
      svgBlueprint:
        '<svg viewBox="0 0 460 170" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="低姿態緊湊複合輪廓側視線稿">' +
        '<line x1="20" y1="142" x2="440" y2="142" stroke="#C2BAB0" stroke-width="1" stroke-dasharray="4 4"/>' +
        '<rect x="74" y="106" width="232" height="30" rx="12" stroke="#2B362C" stroke-width="1.6"/>' +
        '<circle cx="104" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="140" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="176" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="212" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="248" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="280" cy="123" r="9.5" stroke="#726C64" stroke-width="1.2"/>' +
        '<path d="M68 106 L86 90 L282 90 L318 106 Z" stroke="#181715" stroke-width="1.6" fill="#EFECE5"/>' +
        '<path d="M104 90 L122 64 L224 62 L262 78 L254 90 Z" stroke="#181715" stroke-width="1.8" fill="#FFFFFF"/>' +
        '<path d="M224 62 L248 68 L244 82 L262 78" stroke="#8E3B23" stroke-width="2"/>' +
        '<line x1="256" y1="73" x2="430" y2="70" stroke="#181715" stroke-width="4.2" stroke-linecap="round"/>' +
        '</svg>'
    },
    {
      id: 'heavy-bastion',
      code: 'SIL-06',
      name: '高防護深傾斜砲塔輪廓',
      enName: 'Deep-Sloped Heavy Bastion Silhouette',
      proportion: '厚重傾斜堡壘結構 · 經典長砲管比例',
      ballisticTrait: '針對稜線陣地俯角作戰優化的深厚正面裝甲',
      aestheticNote:
        '英式裝甲學派的經典詮釋，將「防禦優先於機動」刻入每一道傾斜折線。高聳而深厚的砲塔前額專為反斜面伏擊陣地打造，流露出沉穩如鑄鐵紀念碑般的厚重氣度。',
      tailoringFeatures: {
        turretCut: '大傾角厚重前額、寬厚側翼防盾',
        hullProfile: '重型側裙裝甲、長軸高承重底盤',
        visualSignature: '莊重厚實剪裁、經典英倫重工雕塑感',
        representativeRegion: '英國（西歐）'
      },
      svgBlueprint:
        '<svg viewBox="0 0 460 170" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="高防護深傾斜砲塔輪廓側視線稿">' +
        '<line x1="20" y1="142" x2="440" y2="142" stroke="#C2BAB0" stroke-width="1" stroke-dasharray="4 4"/>' +
        '<rect x="64" y="102" width="252" height="34" rx="13" stroke="#2B362C" stroke-width="1.6"/>' +
        '<circle cx="96" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="134" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="172" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="210" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="248" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<circle cx="286" cy="121" r="10" stroke="#726C64" stroke-width="1.2"/>' +
        '<path d="M58 102 L78 82 L292 82 L326 102 Z" stroke="#181715" stroke-width="1.6" fill="#EFECE5"/>' +
        '<path d="M98 82 L106 48 L212 46 L266 68 L254 82 Z" stroke="#181715" stroke-width="1.8" fill="#FFFFFF"/>' +
        '<path d="M212 46 L266 68" stroke="#8E3B23" stroke-width="2"/>' +
        '<line x1="258" y1="63" x2="434" y2="60" stroke="#181715" stroke-width="4.2" stroke-linecap="round"/>' +
        '<rect x="334" y="57" width="28" height="7" fill="#EFECE5" stroke="#181715" stroke-width="1.2"/>' +
        '</svg>'
    }
  ];

  var MATERIALS = [
    {
      id: 'chobham-dorchester',
      code: 'MAT-01',
      name: '喬巴姆／杜徹斯特複合裝甲',
      enName: 'Chobham & Dorchester Multi-Layer Composite',
      image: './images/materials/chobham-composite.jpg',
      origin: '英國皇家軍備研發中心 (FVRDE)',
      composition: '燒結氧化鋁陶瓷塊 + 高韌性裝甲鋼 + 彈性聚合物緩衝層',
      surfaceFinish: '霧面防紅外線礦物塗層，表面具低反光啞光質感',
      kineticRating: 88,
      chemicalRating: 95,
      weightEfficiency: '每公噸防護係數 1.45×（對照均質鋼 RHA）',
      description:
        '現代複合裝甲的始祖，將高硬度陶瓷磚封裝於金屬與彈性體夾層之中。當高速金屬射流或穿甲彈芯撞擊時，陶瓷碎裂吸收能量並以側向應力折斷彈體，兼顧抗化學能與抗動能穿甲。'
    },
    {
      id: 'du-mesh',
      code: 'MAT-02',
      name: '貧鈾網格強化複合裝甲',
      enName: 'Depleted Uranium Mesh Reinforced Composite',
      image: null,
      origin: '美國陸軍研究實驗室 (ARL)',
      composition: '高密度貧鈾合金網格（密度 19.1 g/cm³）+ 裝甲鋼包覆殼 + 陶瓷內襯',
      surfaceFinish: '厚重多層密封鋼殼外覆耐候沙漠／北約三色啞光漆',
      kineticRating: 98,
      chemicalRating: 92,
      weightEfficiency: '極高體積防護密度，正面抗動能穿甲表現頂尖',
      description:
        '在喬巴姆複合基礎上嵌入極高密度的貧鈾合金板與鋼網。憑藉近兩倍於鉛的驚人密度與自銳剪切特性，能在有限裝甲厚度內迫使長桿尾翼穩定脫殼穿甲彈劇烈失穩斷裂。',
      svgSwatch:
        '<svg viewBox="0 0 360 210" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="貧鈾網格強化複合裝甲分層剖面圖">' +
        '<rect x="28" y="24" width="304" height="162" fill="#FFFFFF" stroke="#C2BAB0" stroke-width="1"/>' +
        '<rect x="44" y="40" width="272" height="24" fill="#3D443E"/>' +
        '<rect x="44" y="68" width="272" height="32" fill="#8E3B23" fill-opacity="0.18" stroke="#8E3B23" stroke-width="1.2"/>' +
        '<path d="M54 68 L82 100 M84 68 L112 100 M114 68 L142 100 M144 68 L172 100 M174 68 L202 100 M204 68 L232 100 M234 68 L262 100 M264 68 L292 100" stroke="#8E3B23" stroke-width="1.2"/>' +
        '<rect x="44" y="104" width="272" height="26" fill="#D5CFC4"/>' +
        '<rect x="44" y="134" width="272" height="34" fill="#2B362C"/>' +
        '<text x="52" y="56" fill="#FFFFFF" font-size="10" font-family="IBM Plex Mono, monospace">OUTER RHA SHELL (45mm)</text>' +
        '<text x="52" y="88" fill="#6F2B17" font-size="10" font-family="IBM Plex Mono, monospace">DEPLETED URANIUM MESH MATRIX (19.1 g/cm3)</text>' +
        '<text x="52" y="121" fill="#181715" font-size="10" font-family="IBM Plex Mono, monospace">CERAMIC ELASTOMER BUFFER</text>' +
        '<text x="52" y="155" fill="#FFFFFF" font-size="10" font-family="IBM Plex Mono, monospace">INNER SPALL LINER &amp; BACKING PLATE</text>' +
        '</svg>'
    },
    {
      id: 'spaced-wedge-titanium',
      code: 'MAT-03',
      name: '空心楔形間隔與鈦鎢複合層',
      enName: 'Spaced Wedge & Titanium-Ceramic Matrix',
      image: './images/materials/spaced-wedge-titanium.jpg',
      origin: '德國 IBD Deisenroth / 法國 Nexter',
      composition: '雙斜角空心鋼楔 + 非爆炸性反應膨脹夾層 (NERA) + 鈦鎢陶瓷背板',
      surfaceFinish: '精密雷射切割倒角，消光北約綠與炭灰塗裝',
      kineticRating: 93,
      chemicalRating: 94,
      weightEfficiency: '中空結構減輕正面負荷，兼具模組升級彈性',
      description:
        '結合間隔幾何學與非爆炸反應夾層，砲塔前端保留空心楔形腔室，誘導穿甲彈在高速穿入斜面鋼板時發生偏航與斷裂，隨後由高強度陶瓷與鈦合金複合背板徹底吸收殘餘動能。'
    },
    {
      id: 'modular-era',
      code: 'MAT-04',
      name: '模組化雙層爆炸反應裝甲',
      enName: 'Relikt / FY-4 Dual-Plate Modular ERA',
      image: './images/materials/modular-era.jpg',
      origin: '俄羅斯鋼鐵研究院 (NII Stali) / 中國北方工業',
      composition: '雙層飛板鋼盒 + 鈍感含能炸藥夾層 + 內部複合裝甲基底',
      surfaceFinish: '模組化緊固件方塊陣列，呈現立體魚鱗狀防禦肌理',
      kineticRating: 90,
      chemicalRating: 97,
      weightEfficiency: '在 48–55 噸輕量化車體上實現重型等效防護',
      description:
        '透過外掛於車首與砲塔的雙層爆炸反應裝甲盒，在來襲彈藥穿透瞬間引爆鈍感夾層，以高速相向飛出的鋼板剪斷穿甲彈桿並擾亂串聯聚能射流，同時支援戰地單塊快速替換。'
    },
    {
      id: 'nano-crystal-steel',
      code: 'MAT-05',
      name: '奈米晶體高硬度裝甲鋼',
      enName: 'Nano-Crystal Ultra-High-Hardness Forged Steel',
      image: './images/materials/nano-crystal-steel.jpg',
      origin: '日本防衛裝備廳 / 日本製鋼所',
      composition: '奈米級微晶均質鋼板 + 輕量化模組碳化矽陶瓷複合內層',
      surfaceFinish: '細膩拉絲鍛造金屬底材，外覆低可視度消光迷彩塗層',
      kineticRating: 86,
      chemicalRating: 88,
      weightEfficiency: '強度提升約 25%，助力車體維持 44–48 噸級輕盈配重',
      description:
        '專為日本多山與橋梁載重受限地形所研發的冶金傑作。透過奈米尺度熱處理控制鋼材晶粒，在不犧牲韌性的前提下顯著提高硬度，搭配可依任務拆裝的模組化裝甲塊達成重量與防護平衡。'
    },
    {
      id: 'slera-pack',
      code: 'MAT-06',
      name: '模組化混合反應複合裝甲包',
      enName: 'SLERA / Hybrid Modular Armor Cassette',
      image: null,
      origin: '以色列 MANTAK / 韓國國防科學研究所 (ADD)',
      composition: '自限式低爆炸反應層 (SLERA) + 多層斜置陶瓷鋼板 + 主動防禦整合介面',
      surfaceFinish: '大塊面快拆螺栓外殼，耐高溫砂石磨耗塗層',
      kineticRating: 91,
      chemicalRating: 96,
      weightEfficiency: '高度模組化快拆，並針對頂攻彈藥強化砲塔頂部防護',
      description:
        '將傳統被動複合裝甲與自限式反應夾層結合於快拆式外掛模組中，受損後可於野戰環境快速更換整組外殼，同時內建硬殺傷主動防禦雷達與攔截發射器的結構整合基座。',
      svgSwatch:
        '<svg viewBox="0 0 360 210" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="模組化混合反應複合裝甲包剖面圖">' +
        '<rect x="28" y="24" width="304" height="162" fill="#FFFFFF" stroke="#C2BAB0" stroke-width="1"/>' +
        '<polygon points="44,44 316,44 300,72 44,72" fill="#2B362C"/>' +
        '<polygon points="44,78 296,78 282,110 44,110" fill="#D8D2C6" stroke="#726C64" stroke-width="1"/>' +
        '<rect x="44" y="116" width="234" height="22" fill="#8E3B23" fill-opacity="0.2" stroke="#8E3B23" stroke-width="1.2"/>' +
        '<rect x="44" y="144" width="272" height="24" fill="#4E4A45"/>' +
        '<text x="54" y="61" fill="#FFFFFF" font-size="10" font-family="IBM Plex Mono, monospace">MODULAR BOLT-ON CASSETTE SHELL</text>' +
        '<text x="54" y="98" fill="#181715" font-size="10" font-family="IBM Plex Mono, monospace">SLOPED CERAMIC-ALLOY INSERT</text>' +
        '<text x="54" y="131" fill="#6F2B17" font-size="10" font-family="IBM Plex Mono, monospace">SELF-LIMITING REACTIVE LAYER (SLERA)</text>' +
        '<text x="54" y="160" fill="#FFFFFF" font-size="10" font-family="IBM Plex Mono, monospace">STRUCTURAL HULL &amp; APS INTERFACE</text>' +
        '</svg>'
    }
  ];

  var TANKS = [
    {
      id: 'm1a2-abrams',
      accession: 'ARC-US-01',
      name: 'M1A2 SEP v3 艾布蘭',
      enName: 'M1A2 SEP v3 Abrams',
      country: '美國',
      region: '美洲',
      atelier: '通用動力陸地系統（利馬陸軍戰車廠）',
      generation: '第三代半',
      serviceYear: 2020,
      silhouetteId: 'low-slung-faceted',
      materialId: 'du-mesh',
      image: './images/tanks/m1a2-abrams.jpg',
      photoCredit: 'Wikimedia Commons · U.S. Army Public Domain',
      weightTons: 66.8,
      powerHp: 1500,
      powerToWeight: 22.5,
      maxSpeedKmh: 67,
      rangeKm: 426,
      crew: 4,
      loaderType: '人工裝填（獨立隔艙防爆洩壓設計）',
      mainGun: '120 mm M256 44倍徑滑膛砲',
      engine: 'Honeywell AGT1500 多燃料燃氣渦輪引擎',
      aps: 'Trophy 戰利品主動防禦系統（選配整合）',
      dimensions: '車長 9.77 m × 車寬 3.66 m × 車高 2.44 m',
      silhouetteNotes:
        '艾布蘭的視覺語彙由極具張力的寬幅低矮比例主導。超寬車身與修長的尾艙彈藥庫拉出如水平雕塑般的流暢基線，車首裝甲以近乎銳角的大傾角向地面俯衝，使整車呈現無可錯認的厚重威儀。',
      materialNotes:
        '正面砲塔與車首導入第三代貧鈾網格強化複合裝甲，於鋼板與陶瓷夾層中嵌入高密度貧鈾合金結構，大幅提升對高速長桿尾翼穩定脫殼穿甲彈的抗穿透能力，並於 SEP v3 強化底盤防雷與配電系統。'
    },
    {
      id: 'leopard-2a7',
      accession: 'ARC-DE-02',
      name: '豹 2A7V',
      enName: 'Leopard 2A7V',
      country: '德國',
      region: '歐洲',
      atelier: 'KNDS Deutschland（原克勞斯-瑪菲·威格曼 KMW）',
      generation: '第三代半',
      serviceYear: 2021,
      silhouetteId: 'arrowhead-wedge',
      materialId: 'spaced-wedge-titanium',
      image: './images/tanks/leopard-2a7.jpg',
      photoCredit: 'Wikimedia Commons · CC BY-SA 4.0',
      weightTons: 66.5,
      powerHp: 1500,
      powerToWeight: 22.6,
      maxSpeedKmh: 63,
      rangeKm: 450,
      crew: 4,
      loaderType: '人工裝填',
      mainGun: '120 mm Rh-120 L/55A1 55倍徑高壓滑膛砲',
      engine: 'MTU MB 873 Ka-501 V12 雙渦輪增壓柴油引擎',
      aps: 'Trophy 主動防禦系統（A7A1/A8 整合規格）',
      dimensions: '車長 10.97 m × 車寬 3.76 m × 車高 3.03 m',
      silhouetteNotes:
        '作為楔形箭頭砲塔美學的奠基者，豹 2A7V 的立面線條宛如精密的德意志工業建築。前伸的雙斜角楔形附加裝甲與超長 55 倍徑砲管形成極具銳氣的幾何張力，在北約各國間樹立了當代重型戰車的標準比例。',
      materialNotes:
        '採用空心楔形間隔結構與多層非爆炸反應複合材質（NERA），並在 A7V 批次於車首加裝厚重模組化複合裝甲包，外層搭配多光譜偽裝與熱訊號抑制塗層，平衡高壓穿甲彈與城市反裝甲火箭威脅。'
    },
    {
      id: 'type-10',
      accession: 'ARC-JP-03',
      name: '10 式戰車',
      enName: 'JGSDF Type 10 (Hitomaru)',
      country: '日本',
      region: '亞洲',
      atelier: '三菱重工業（MHI 相模原製作所）',
      generation: '第三代半',
      serviceYear: 2012,
      silhouetteId: 'arrowhead-wedge',
      materialId: 'nano-crystal-steel',
      image: './images/tanks/type-10.jpg',
      photoCredit: 'Wikimedia Commons · CC BY-SA 4.0',
      weightTons: 44.0,
      powerHp: 1200,
      powerToWeight: 27.3,
      maxSpeedKmh: 70,
      rangeKm: 440,
      crew: 3,
      loaderType: '尾艙自動裝彈機',
      mainGun: '120 mm 日本製鋼所 L/44 滑膛砲',
      engine: '三菱 8VA34WT V8 柴油引擎 + HMT 無段變速箱',
      aps: '雷射預警系統與多光譜煙霧彈（軟殺傷防禦）',
      dimensions: '車長 9.42 m × 車寬 3.24 m × 車高 2.30 m',
      silhouetteNotes:
        '10 式戰車將楔形砲塔語彙收斂為極致輕盈、俐落的東亞精密比例。僅 2.30 公尺的低矮車高搭配全主動液氣壓懸吊，使機體能如武士鞠躬般前傾、後仰或側傾，精準貼合日本山地稜線地形。',
      materialNotes:
        '運用日本獨有奈米晶體高硬度均質鋼搭配模組化陶瓷複合裝甲塊，可依戰術橋梁載重切換 40 噸基本運輸態、44 噸標準戰備態與 48 噸重裝態，展現如高級機能服般靈活的「分層穿戴式」防禦哲學。'
    },
    {
      id: 'k2-black-panther',
      accession: 'ARC-KR-04',
      name: 'K2 黑豹',
      enName: 'K2 Black Panther',
      country: '韓國',
      region: '亞洲',
      atelier: '現代樂鐵（Hyundai Rotem 昌原工廠）',
      generation: '第三代半',
      serviceYear: 2014,
      silhouetteId: 'modular-angular-box',
      materialId: 'slera-pack',
      image: './images/tanks/k2-black-panther.jpg',
      photoCredit: 'Wikimedia Commons · U.S. Army Public Domain',
      weightTons: 55.0,
      powerHp: 1500,
      powerToWeight: 27.3,
      maxSpeedKmh: 70,
      rangeKm: 450,
      crew: 3,
      loaderType: '尾艙自動裝彈機（每分鐘最高 10 發）',
      mainGun: '120 mm CN08 55倍徑滑膛砲',
      engine: '斗山 DV27K 12缸水冷柴油引擎',
      aps: 'VIRSS 軟殺傷干擾系統（預留 KAPS 硬殺傷介面）',
      dimensions: '車長 10.80 m × 車寬 3.60 m × 車高 2.40 m',
      silhouetteNotes:
        'K2 黑豹擁有極具辨識度的修長方角模組砲塔與緊緻三員座艙。導入可獨立控制每一對負重輪的 ISU 臂式液氣壓懸吊後，整車不僅能伏低車身隱藏於山脊後方，更能主動抬升車尾以擴大主砲俯角。',
      materialNotes:
        '正面採用韓國國防科學研究所研發的 KSAP 複合裝甲模組，側翼與頂部則依任務加掛非爆炸反應裝甲（NERA）與模組化反應裝甲包，在 55 噸級中量級架構下兼顧高功重比與正面抗 120mm 穿甲彈能力。'
    },
    {
      id: 'challenger-2',
      accession: 'ARC-UK-05',
      name: '挑戰者 2',
      enName: 'FV4034 Challenger 2',
      country: '英國',
      region: '歐洲',
      atelier: '維克斯防務系統 / BAE 系統',
      generation: '第三世代',
      serviceYear: 1998,
      silhouetteId: 'heavy-bastion',
      materialId: 'chobham-dorchester',
      image: './images/tanks/challenger-2.jpg',
      photoCredit: 'Wikimedia Commons · UK MOD OGL v1.0',
      weightTons: 64.0,
      powerHp: 1200,
      powerToWeight: 18.8,
      maxSpeedKmh: 59,
      rangeKm: 450,
      crew: 4,
      loaderType: '人工裝填（分裝式彈藥與裝甲儲存罐）',
      mainGun: '120 mm L30A1 55倍徑線膛砲',
      engine: 'Perkins CV12-6A V12 雙渦輪柴油引擎',
      aps: '多光譜煙霧發射系統（挑戰者 3 升級納入 Trophy）',
      dimensions: '車長 11.55 m × 車寬 3.52 m × 車高 2.49 m',
      silhouetteNotes:
        '挑戰者 2 的外觀散發著濃厚的英倫重工典雅與堡壘厚重感。深斜面的高防護砲塔前額、寬大的車體側裙與長比例砲管，塑造出沉著穩健的視覺重心，專為防禦作戰與遠距離精準射擊而生。',
      materialNotes:
        '身披英國高度機密的第二代喬巴姆複合裝甲「杜徹斯特（Dorchester Level 2）」，並可於城鎮戰環境外掛厚重的戰區附加裝甲組（TES），結合分裝式藥包防火隔艙，締造極為出色的戰場生存紀錄。'
    },
    {
      id: 'leclerc',
      accession: 'ARC-FR-06',
      name: '勒克萊爾 XLR',
      enName: 'AMX-56 Leclerc',
      country: '法國',
      region: '歐洲',
      atelier: 'KNDS France（原 Nexter / GIAT）',
      generation: '第三代半',
      serviceYear: 1992,
      silhouetteId: 'modular-angular-box',
      materialId: 'spaced-wedge-titanium',
      image: './images/tanks/leclerc.jpg',
      photoCredit: 'Wikimedia Commons · OpenPhoto CC BY-SA 2.5',
      weightTons: 57.4,
      powerHp: 1500,
      powerToWeight: 26.1,
      maxSpeedKmh: 71,
      rangeKm: 550,
      crew: 3,
      loaderType: '尾艙自動裝彈機（22 發即用彈）',
      mainGun: '120 mm CN120-26 52倍徑滑膛砲',
      engine: 'Wärtsilä V8X-1500 Hyperbar 超高壓增壓柴油引擎',
      aps: 'GALIX 自我防衛與多頻段紅外線干擾彈',
      dimensions: '車長 9.87 m × 車寬 3.71 m × 車高 2.53 m',
      silhouetteNotes:
        '勒克萊爾堪稱裝甲界的法式極簡建築美學代表。全車外觀幾乎不見冗餘的焊接凸起，所有裝甲區塊皆收束為平整俐落的幾何箱體，緊湊的車長搭配流暢的尾艙收邊，展現罕見的洗鍊速度感。',
      materialNotes:
        '外層採用獨樹一幟的可抽換式模組裝甲箱，內部融合鋼材、鈦合金、高硬度陶瓷與半反應複合層。單一裝甲模組受創後可直接以吊具抽換更新，將高級成衣的「模組替換」概念完美移植至裝甲防護。'
    },
    {
      id: 'merkava-mk4',
      accession: 'ARC-IL-07',
      name: '梅卡瓦 Mk.4M 戰車',
      enName: 'Merkava Mk 4M Windbreaker',
      country: '以色列',
      region: '中東與歐亞',
      atelier: '以色列國防部戰車局（MANTAK）',
      generation: '第三代半',
      serviceYear: 2004,
      silhouetteId: 'front-engine-sloped',
      materialId: 'slera-pack',
      image: './images/tanks/merkava-mk4.jpg',
      photoCredit: 'Wikimedia Commons · CC BY-SA 3.0',
      weightTons: 65.0,
      powerHp: 1500,
      powerToWeight: 23.1,
      maxSpeedKmh: 64,
      rangeKm: 500,
      crew: 4,
      loaderType: '半自動旋轉彈鼓輔助人工裝填',
      mainGun: '120 mm MG253 44倍徑滑膛砲',
      engine: 'GD883（MTU MT883 授權版）V12 柴油引擎',
      aps: 'Trophy（風衣）硬殺傷主動防禦系統標準配備',
      dimensions: '車長 9.04 m × 車寬 3.72 m × 車高 2.66 m',
      silhouetteNotes:
        '梅卡瓦 Mk.4 擁有全球主力戰車中最富雕塑感與原創性的輪廓。動力艙前置使車首拉出如飛翼般的低斜長鼻，後置砲塔則如層疊貝殼緊密包裹，砲塔後緣垂掛的鋼珠鍊幕更成為其無可取代的視覺簽名。',
      materialNotes:
        '全車披覆厚重的大斜面模組化複合裝甲包（含砲塔頂部強化抗頂攻層），受損可快速拆換；更率先將「風衣（Trophy）」硬殺傷主動防禦雷達整合於砲塔兩側，建立由外而內的多層防禦結界。'
    },
    {
      id: 't-90m',
      accession: 'ARC-RU-08',
      name: 'T-90M 突破',
      enName: 'T-90M Proryv',
      country: '俄羅斯',
      region: '中東與歐亞',
      atelier: '烏拉爾車輛廠（Uralvagonzavod）',
      generation: '第三代半',
      serviceYear: 2020,
      silhouetteId: 'compact-low-profile',
      materialId: 'modular-era',
      image: './images/tanks/t-90m.jpg',
      photoCredit: 'Wikimedia Commons · CC BY 4.0',
      weightTons: 48.0,
      powerHp: 1130,
      powerToWeight: 23.5,
      maxSpeedKmh: 70,
      rangeKm: 550,
      crew: 3,
      loaderType: '底盤轉盤式自動裝彈機 + 尾艙備彈箱',
      mainGun: '125 mm 2A46M-5 滑膛砲（支援砲射反戰車飛彈）',
      engine: 'V-92S2F V12 渦輪增壓柴油引擎',
      aps: '雷射預警聯動多光譜氣溶膠煙幕與防熱訊號斗篷',
      dimensions: '車長 9.53 m × 車寬 3.78 m × 車高 2.23 m',
      silhouetteNotes:
        'T-90M 延續俄系戰車極致低矮的緊湊身形，並以全新焊接砲塔與獨立尾艙儲彈箱重新定義了線條比例。外層環繞斜置的反應裝甲塊與砲塔下方細密格柵，營造出極具立體層次的重甲織紋。',
      materialNotes:
        '全面換裝「化石（Relikt）」雙層爆炸反應裝甲模組，能同時削弱串聯聚能破甲彈與高速動能穿甲彈威力；車身內部襯覆芳綸防崩落內襯，並可披覆「披肩（Nakidka）」雷達與紅外線吸收織物。'
    },
    {
      id: 'ztz-99a',
      accession: 'ARC-CN-09',
      name: '99A 式主戰坦克',
      enName: 'ZTZ-99A Main Battle Tank',
      country: '中國',
      region: '亞洲',
      atelier: '內蒙古第一機械集團（617 廠）',
      generation: '第三代半',
      serviceYear: 2011,
      silhouetteId: 'compact-low-profile',
      materialId: 'modular-era',
      image: './images/tanks/ztz-99a.jpg',
      photoCredit: 'Wikimedia Commons · CC BY-SA 4.0',
      weightTons: 55.0,
      powerHp: 1500,
      powerToWeight: 27.3,
      maxSpeedKmh: 75,
      rangeKm: 500,
      crew: 3,
      loaderType: '底盤轉盤式自動裝彈機',
      mainGun: '125 mm ZPT-98 50倍徑高膛壓滑膛砲',
      engine: '150HB 12缸橫置渦輪增壓柴油引擎',
      aps: 'JD-3 主動雷射壓制干擾系統',
      dimensions: '車長 11.00 m × 車寬 3.50 m × 車高 2.37 m',
      silhouetteNotes:
        '99A 式融合歐亞低姿態底盤與西方楔形箭頭語彙，修長且稜角分明的焊接砲塔前端綴以雙層重疊反應裝甲楔塊。整車視覺比例緊實銳利，並搭配高馬力動力組展現強悍的公路突擊姿態。',
      materialNotes:
        '基底為多層複合裝甲結構，正面與砲塔前緣大量覆蓋 FY-4 雙層防穿甲重型爆炸反應裝甲（可對抗動能穿甲彈與串聯彈頭），配合獨立的雷射主動壓制系統，構築複合式多維防護網。'
    },
    {
      id: 'c1-ariete',
      accession: 'ARC-IT-10',
      name: '公羊 C1 / AMV',
      enName: 'C1 Ariete Main Battle Tank',
      country: '義大利',
      region: '歐洲',
      atelier: '依維柯—奧托梅萊拉聯盟（CIO）',
      generation: '第三世代',
      serviceYear: 1995,
      silhouetteId: 'modular-angular-box',
      materialId: 'chobham-dorchester',
      image: './images/tanks/c1-ariete.jpg',
      photoCredit: 'Wikimedia Commons · Italian Army CC BY 4.0',
      weightTons: 54.0,
      powerHp: 1270,
      powerToWeight: 23.5,
      maxSpeedKmh: 65,
      rangeKm: 550,
      crew: 4,
      loaderType: '人工裝填',
      mainGun: '120 mm OTO Melara 44倍徑滑膛砲',
      engine: 'Iveco V12 MTCA 雙渦輪柴油引擎（AMV 升級至 1,500 hp）',
      aps: 'GALIX 煙霧發射系統與雷射告警接收器',
      dimensions: '車長 9.67 m × 車寬 3.61 m × 車高 2.50 m',
      silhouetteNotes:
        '義大利公羊戰車展現南歐工業設計對輕量化與流暢斜面的偏愛。砲塔兩頰採乾淨的大傾角平直折面，省略過度厚重的外掛套件，在阿爾卑斯山地與丘陵戰場維持靈敏而修長的車體輪廓。',
      materialNotes:
        '採用鋼質與複合陶瓷多層結構，並針對維和與高強度作戰開發了 WAR（重裝戰時套件）與 PSO（和平支援套件）兩套模組化外掛附加裝甲，可依戰區威脅快速轉換防護等級。'
    },
    {
      id: 'strv-122',
      accession: 'ARC-SE-11',
      name: 'Strv 122 瑞典重裝型',
      enName: 'Stridsvagn 122',
      country: '瑞典',
      region: '歐洲',
      atelier: 'KNDS / 博福斯（Bofors）與 Hägglunds 聯合生產',
      generation: '第三代半',
      serviceYear: 1997,
      silhouetteId: 'arrowhead-wedge',
      materialId: 'spaced-wedge-titanium',
      image: './images/tanks/strv-122.jpg',
      photoCredit: 'Wikimedia Commons · CC BY-SA 3.0',
      weightTons: 62.5,
      powerHp: 1500,
      powerToWeight: 24.0,
      maxSpeedKmh: 68,
      rangeKm: 550,
      crew: 4,
      loaderType: '人工裝填',
      mainGun: '120 mm L/44 滑膛砲（整合瑞典火控電腦）',
      engine: 'MTU MB 873 Ka-501 雙渦輪柴油引擎',
      aps: 'GALIX 煙霧防禦系統與全車頂部強化防頂攻裝甲',
      dimensions: '車長 9.97 m × 車寬 3.75 m × 車高 3.00 m',
      silhouetteNotes:
        '以德系楔形箭頭輪廓為藍本，Strv 122 在砲塔頂部與車首進一步加厚層疊幾何護甲，並在車身四周導入北歐深林多邊形迷彩。整座機體宛如為寒帶針葉林與雪原量身訂製的重型冬裝大衣。',
      materialNotes:
        '除了標準的楔形間隔複合裝甲外，瑞典軍方特別針對車首首上、砲塔頂部（抗攻頂子母彈）與車底加裝專屬厚重複合模組，並配備瑞典 Barracuda 多光譜隱身偽裝系統降低熱影像辨識度。'
    },
    {
      id: 'altay',
      accession: 'ARC-TR-12',
      name: '阿勒泰主力戰車',
      enName: 'Altay T1 Main Battle Tank',
      country: '土耳其',
      region: '中東與歐亞',
      atelier: 'BMC 國防工業（Otokar 技術設計）',
      generation: '第三代半',
      serviceYear: 2025,
      silhouetteId: 'low-slung-faceted',
      materialId: 'slera-pack',
      image: './images/tanks/altay.jpg',
      photoCredit: 'Wikimedia Commons · CC BY-SA 4.0',
      weightTons: 65.0,
      powerHp: 1500,
      powerToWeight: 23.1,
      maxSpeedKmh: 65,
      rangeKm: 450,
      crew: 4,
      loaderType: '人工裝填（獨立隔艙防爆洩壓尾艙）',
      mainGun: '120 mm MKE 55倍徑滑膛砲',
      engine: '1,500 hp 重型渦輪增壓柴油動力包',
      aps: 'AKKOR 國產硬殺傷主動防禦系統',
      dimensions: '車長 10.30 m × 車寬 3.90 m × 車高 2.60 m',
      silhouetteNotes:
        '阿勒泰結合了東亞現代火控技術與寬幅重型西方砲塔剪裁。採七對負重輪加長底盤支撐厚重的新型四員砲塔，外輪廓線條剛直飽滿，並於車體側翼覆蓋大型高密度反應裝甲裙板。',
      materialNotes:
        '搭載土耳其 Roketsan 研發的新世代硼碳化陶瓷複合裝甲與模組化反應裝甲包，並於量產 T1 批次原生整合 AKKOR 360 度主動防禦雷達與破片攔截彈，提供面向次世代戰場的全面防護。'
    }
  ];

  global.ARMOR_ARCHIVE_DATA = {
    silhouettes: SILHOUETTES,
    materials: MATERIALS,
    tanks: TANKS
  };
})(window);
