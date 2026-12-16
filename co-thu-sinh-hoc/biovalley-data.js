/**
 * BIOVALLEY: TRANG TRẠI SỰ SỐNG — KHO DỮ LIỆU SINH HỌC CHUẨN HSG THPT (11 & 12)
 * Chứa:
 * - 14 Thẻ Sổ Tay Bio-Dex (Giấy da cổ)
 * - 10 Đơn Đặt Hàng Dân Làng tình huống vận dụng
 * - Dữ liệu Bàn Lai Tạo (Mendel, Tương tác 9:7, Morgan hoán vị f, Correns ngoài nhân)
 * - Dữ liệu DNA Tái Tổ Hợp 4 bước, Hardy–Weinberg, Phả hệ 3 thế hệ & Bio-Scanner
 */

window.BIOVALLEY_DATA = {
  // =========================================================================
  // 1. SỔ TAY BIO-DEX (14 THẺ KIẾN THỨC GIẤY DA CỔ)
  // =========================================================================
  BIODEX_ENTRIES: [
    {
      id: "hydrangea_blue",
      zone: "hydro",
      title: "Thường Biến Cẩm Tú Cầu (pH < 6,0)",
      tag: "Sinh học 12 • Thường biến",
      summary: "Cùng một kiểu gene quy định sắc tố anthocyanin, nhưng ở đất/dung dịch chua (pH < 6,0), ion Al³⁺ hòa tan mạnh tạo phức chất màu xanh lam rực rỡ ở cánh hoa.",
      essence: "Kiểu gene quy định giới hạn mức phản ứng; môi trường (pH đất) quyết định kiểu hình cụ thể trong mức phản ứng đó."
    },
    {
      id: "hydrangea_pink",
      zone: "hydro",
      title: "Thường Biến Cẩm Tú Cầu (pH > 7,0)",
      tag: "Sinh học 12 • Mức phản ứng",
      summary: "Khi môi trường kiềm nhẹ (pH > 7,0), nhôm kết tủa thành dạng không tan Al(OH)₃ nên rễ không hấp thụ được Al³⁺, hoa biểu hiện sắc hồng đậm tự nhiên.",
      essence: "Khi pH 6,0–7,0 hoa có màu tím pastel trung gian. Thường biến không làm biến đổi vật chất di truyền nên không di truyền."
    },
    {
      id: "mineral_mg_n",
      zone: "hydro",
      title: "Vai Trò Sinh Lý Của Mg²⁺, N, P, K",
      tag: "Sinh học 11 • Dinh dưỡng khoáng",
      summary: "Mg²⁺ là nguyên tử trung tâm của nhân porphyrin trong phân tử diệp lục (chlorophyll). Thiếu Mg²⁺ làm lá già mất màu xanh thịt lá nhưng vẫn giữ gân lá xanh; thiếu N làm cây còi cọc và lá vàng đều.",
      essence: "Cần cân đối hàm lượng dinh dưỡng: N (protein, axit nucleic), P (ATP, màng tế bào), K (điều tiết đóng mở khí khổng, hoạt hóa enzyme)."
    },
    {
      id: "osmotic_shock",
      zone: "hydro",
      title: "Sốc Thẩm Thấu & Hạn Sinh Lý",
      tag: "Sinh học 11 • Trao đổi nước",
      summary: "Khi tổng nồng độ muối khoáng quá cao, thế nước của dung dịch thủy canh hạ xuống thấp hơn dịch bào tế bào lông hút, nước bị kéo ngược ra ngoài khiến cây rũ xuống dù ngập trong nước.",
      essence: "Cách khắc phục: Bổ sung nước tinh khiết bằng Bình tưới để pha loãng nồng độ khoáng, phục hồi chênh lệch thế nước."
    },
    {
      id: "fish_respiration",
      zone: "animal",
      title: "Hô Hấp Mang Cá & Dòng Chảy Ngược Chiều",
      tag: "Sinh học 11 • Hô hấp động vật",
      summary: "Cá Koi lấy O₂ hòa tan trong nước qua các phiến mang theo cơ chế dòng nước ngược chiều với dòng máu mao mạch, giúp thu nhận >80% lượng oxy hòa tan.",
      essence: "Khi O₂ hòa tan giảm thấp hoặc nguồn khí ô nhiễm, cần sục khí O₂ và lọc sạch không khí để đảm bảo hô hấp hiếu khí tạo ATP."
    },
    {
      id: "adrenaline_heart",
      zone: "animal",
      title: "Phản Ứng Stress, Adrenaline & Nhịp Tim",
      tag: "Sinh học 11 • Tuần hoàn & Thần kinh",
      summary: "Tiếng sấm hoặc kích thích đột ngột kích hoạt hệ thần kinh giao cảm và tủy thượng thận tiết Adrenaline, làm nút xoang nhĩ phát xung nhanh và tăng nhịp tim, huyết áp.",
      essence: "Vuốt ve nhẹ nhàng kích thích hệ thần kinh đối giao cảm (dây phế vị tiết acetylcholine), giúp hạ nhịp tim và đưa nội môi về trạng thái thư giãn."
    },
    {
      id: "specific_immunity",
      zone: "animal",
      title: "Miễn Dịch Chủ Động & Kháng Thể Đặc Hiệu",
      tag: "Sinh học 11 • Miễn dịch",
      summary: "Tiêm Vaccine đưa kháng nguyên đã làm suy yếu/bất hoạt vào cơ thể, kích thích tế bào lympho B và T nhớ ghi nhớ miễn dịch và sinh kháng thể bảo vệ lâu dài.",
      essence: "Tạo lớp khiên miễn dịch đặc hiệu giúp dập tắt nhanh mầm bệnh khi tái nhiễm nhờ đáp ứng thứ phát mạnh mẽ."
    },
    {
      id: "homeostasis_test",
      zone: "animal",
      title: "Cân Bằng Nội Môi & Chức Năng Lọc Thận",
      tag: "Sinh học 11 • Cân bằng nội môi",
      summary: "Que thử sinh hóa kiểm tra đồng thời đường huyết (Insulin/Glucagon), pH máu (~7,35–7,45 nhờ hệ đệm bicarbonat, photphat, protein) và áp suất thẩm thấu (ADH & thận).",
      essence: "Khi áp suất thẩm thấu tăng hoặc mất cân bằng điện giải, bổ sung nước và chất điện giải giúp phục hồi cân bằng nội môi."
    },
    {
      id: "morgan_linkage",
      zone: "lab",
      title: "Liên Kết Hoàn Toàn & Hoán Vị Gene (Morgan)",
      tag: "Sinh học 12 • Quy luật Morgan",
      summary: "Các gene nằm trên cùng một NST phân li cùng nhau (liên kết), nhưng trong kỳ đầu giảm phân I có thể trao đổi chéo giữa các cromatit không chị em tạo giao tử hoán vị với tần số f ≤ 50%.",
      essence: "Hoán vị gene làm tăng biến dị tổ hợp, phá vỡ nhóm gene liên kết xấu và giúp lập bản đồ khoảng cách tương đối giữa các gene (1% f = 1 cM)."
    },
    {
      id: "correns_maternal",
      zone: "lab",
      title: "Di Truyền Ngoài Nhân Theo Dòng Mẹ (Correns)",
      tag: "Sinh học 12 • Di truyền tế bào chất",
      summary: "Khi thụ tinh, hợp tử nhận gần như toàn bộ tế bào chất (chứa lục lạp, ti thể mang DNA vòng) từ tế bào trứng của mẹ, nên kiểu hình đời con luôn biểu hiện giống mẹ.",
      essence: "Phép lai thuận và lai nghịch cho kết quả khác nhau; tính trạng không phân li theo quy luật nhân Mendel."
    },
    {
      id: "operon_lac",
      zone: "lab",
      title: "Cơ Chế Điều Hòa Operon Lac (Jacob & Monod)",
      tag: "Sinh học 12 • Điều hòa hoạt động gene",
      summary: "Khi không có lactose, protein ức chế (do gene điều hòa lacI mã hóa) bám chặt vùng vận hành O ngăn RNA polymerase phiên mã cụm gene Z, Y, A.",
      essence: "Khi bổ sung Lactose (allolactose), chất cảm ứng gắn vào protein ức chế làm biến đổi cấu hình không gian khiến nó rời khỏi O, giải phóng RNA polymerase phiên mã tổng hợp enzyme phân giải lactose."
    },
    {
      id: "polyploid_3n",
      zone: "lab",
      title: "Đa Bội Lẻ 3n & Dưa Hấu Không Hạt",
      tag: "Sinh học 12 • Đột biến NST",
      summary: "Xử lý Colchicine ngăn cản hình thành thoi phân bào ở cây 2n để tạo thể tứ bội 4n; sau đó cho lai 4n × 2n thu được hợp tử tam bội 3n.",
      essence: "Thể 3n có tế bào to, sinh trưởng mạnh nhưng bộ 3 NST tương đồng phân li rối loạn khi giảm phân nên giao tử bất thụ, tạo quả không hạt."
    },
    {
      id: "rdna_tech",
      zone: "lab",
      title: "Quy Trình Tạo DNA Tái Tổ Hợp (GMO)",
      tag: "Sinh học 12 • Công nghệ gene",
      summary: "Gồm 4 bước chuẩn xác: (1) Tách chiết DNA tế bào cho & thể truyền plasmid -> (2) Cắt cùng loại enzyme giới hạn (Restriction Enzyme) tạo đầu dính -> (3) Nối bằng DNA Ligase -> (4) Biến nạp vào tế bào nhận.",
      essence: "Cho phép chuyển gene tổng hợp protein quý (như insulin người) vào vi khuẩn sinh sản nhanh."
    },
    {
      id: "hardy_pedigree",
      zone: "lab",
      title: "Cân Bằng Hardy–Weinberg & Liệu Pháp Gene",
      tag: "Sinh học 12 • Quần thể & Phả hệ",
      summary: "Quần thể ngẫu phối lớn không chịu tác động nhân tố tiến hóa đạt cân bằng khi tần số kiểu gene thỏa mãn p² AA + 2pq Aa + q² aa = 1.",
      essence: "Phân tích phả hệ giúp xác định quy luật di truyền (trội/lặn, NST thường/X) và áp dụng liệu pháp gene đưa gene lành thay thế/bổ sung cho tế bào bệnh."
    }
  ],

  // =========================================================================
  // 2. BẢNG ĐƠN ĐẶT HÀNG DÂN LÀNG (10 ĐƠN HÀNG TÌNH HUỐNG VẬN DỤNG)
  // =========================================================================
  ORDERS: [
    {
      id: "ord_01",
      npc: "Cô Bán Hoa Lan Anh",
      avatar: "💐",
      title: "Cẩm tú cầu xanh lam đón lễ hội",
      request: "“Cô cần một chậu Cẩm tú cầu nở hoa xanh dương thật tươi, cây khỏe không thiếu khoáng chất nhé!”",
      hint: "Điều chỉnh bể thủy canh pH < 6,0 (dùng Axit pH-) và giữ các khoáng N, P, K, Mg ổn định trên 45%.",
      rewardGold: 180,
      rewardRP: 25
    },
    {
      id: "ord_02",
      npc: "Bác Hai Thủy Canh",
      avatar: "🧑‍🌾",
      title: "Cẩm tú cầu hồng đậm cân bằng khoáng",
      request: "“Vườn bác đang cần mẫu Cẩm tú cầu màu hồng đậm (pH > 7,0) với dinh dưỡng cân đối không bị sốc thẩm thấu.”",
      hint: "Chỉnh pH > 7,0 bằng Bazơ (pH+), giữ N, P, K, Mg đều từ 55% đến 85% để tránh sốc thẩm thấu.",
      rewardGold: 210,
      rewardRP: 30
    },
    {
      id: "ord_03",
      npc: "Em Bi Yêu Cá",
      avatar: "👧",
      title: "Cấp cứu bể Cá Koi thiếu oxy",
      request: "“Anh ơi cá Koi nhà em nổi đầu vì thiếu oxy, lại vừa có đợt khói bụi bay vào sân nữa!”",
      hint: "Sang Phân khu 2: Kéo Máy sục khí vào bể cá Koi (O₂ ≥ 75%) và bật/kéo Máy lọc khí giữ không khí sạch.",
      rewardGold: 200,
      rewardRP: 28
    },
    {
      id: "ord_04",
      npc: "Chú Tư Chăn Nuôi",
      avatar: "🤠",
      title: "Trấn an Cừu Bông & Tiêm phòng",
      request: "“Cừu Bông vừa giật mình vì tiếng sấm nên tim đập mạnh lắm! Nhờ cháu dỗ dành hạ nhịp tim và tiêm Vaccine phòng bệnh giúp chú.”",
      hint: "Vuốt ve trực tiếp lên thân Cừu Bông để hạ Adrenaline xuống thấp (< 25) và kéo Kim tiêm Vaccine cho Cừu Bông.",
      rewardGold: 240,
      rewardRP: 35
    },
    {
      id: "ord_05",
      npc: "Trạm Xá Đầu Làng",
      avatar: "🩺",
      title: "Kiểm tra nội môi & Bù điện giải",
      request: "“Hãy kiểm tra chỉ số sinh hóa máu cho thú cưng và bổ sung nước điện giải để thận điều hòa nội môi cân bằng.”",
      hint: "Kéo Que thử sinh hóa chấm vào thú bất kỳ, sau đó kéo Nước & Điện giải để cân bằng áp suất thẩm thấu.",
      rewardGold: 220,
      rewardRP: 32
    },
    {
      id: "ord_06",
      npc: "Thầy Giáo Sinh Học",
      avatar: "👨‍🏫",
      title: "Thí nghiệm Hoán vị gene (Morgan)",
      request: "“Thầy cần minh họa phép lai có hoán vị gene với tần số f khác 0 và f ≤ 40% để học sinh thấy xuất hiện đủ 4 lớp kiểu hình.”",
      hint: "Vào Phân khu 3 -> Bàn Lai Tạo -> chọn 'Hoán vị gene (Morgan)', chỉnh tần số f (10%–40%) và bấm Lai tạo.",
      rewardGold: 260,
      rewardRP: 40
    },
    {
      id: "ord_07",
      npc: "Bác Nông Dân E. coli",
      avatar: "🧫",
      title: "Kích hoạt Operon Lac sản xuất Enzyme",
      request: "“Bồn lên men vi khuẩn E. coli đang bị protein ức chế khóa chặt vùng O! Cháu hãy cảm ứng bật cụm gene Z, Y, A nhé.”",
      hint: "Vào Phân khu 3 -> Bồn Lên Men E. coli -> kéo phân tử Lactose thả vào bồn để bật phiên mã tổng hợp enzyme.",
      rewardGold: 270,
      rewardRP: 42
    },
    {
      id: "ord_08",
      npc: "Chủ Vựa Dưa Hấu",
      avatar: "🍉",
      title: "Giống Dưa hấu tam bội 3n không hạt",
      request: "“Khách thành phố rất chuộng dưa hấu không hạt! Nhờ phòng Lab dùng Colchicine tạo ra giống 3n từ dưa 2n và phục hồi ô đất nhiễm độc.”",
      hint: "Vào Phân khu 3 -> Bàn Đột Biến & Phục Hồi Đất -> tạo thành công Dưa 3n và làm sạch đất bằng vi sinh.",
      rewardGold: 300,
      rewardRP: 48
    },
    {
      id: "ord_09",
      npc: "Kỹ Sư Công Nghệ Sinh Học",
      avatar: "🧬",
      title: "Lắp ráp thành công DNA Tái Tổ Hợp",
      request: "“Hãy sắp xếp đúng quy trình 4 bước tạo plasmid tái tổ hợp mang gene Insulin người để đưa vào vi khuẩn.”",
      hint: "Vào Phân khu 3 -> Công Nghệ Gene & Phả Hệ -> hoàn thành đúng thứ tự 4 bước DNA tái tổ hợp.",
      rewardGold: 310,
      rewardRP: 50
    },
    {
      id: "ord_10",
      npc: "Viện Di Truyền Y Học",
      avatar: "🔬",
      title: "Kiểm định Hardy–Weinberg & Liệu pháp Gene",
      request: "“Kiểm định cân bằng di truyền quần thể và thực hiện liệu pháp gene chữa bệnh di truyền lặn trong sổ phả hệ 3 thế hệ.”",
      hint: "Vào Phân khu 3 -> Công Nghệ Gene & Phả Hệ -> hoàn tất kiểm định Hardy–Weinberg và bấm Liệu pháp Gene.",
      rewardGold: 340,
      rewardRP: 60
    }
  ],

  // =========================================================================
  // 3. DỮ LIỆU BÀN LAI TẠO DI TRUYỀN (CHỌN CÁ THỂ BỐ MẸ & TÍNH TOÁN ĐỘNG)
  // =========================================================================
  CROSS_MODES: {
    mendel: {
      name: "Phân ly độc lập (Mendel)",
      desc: "Hai cặp gene (A: vàng, a: xanh; B: trơn, b: nhăn) nằm trên 2 cặp NST tương đồng khác nhau. Tự chọn cặp bố mẹ để kiểm chứng tỉ lệ!",
      femaleOptions: [
        { id: "AaBb", label: "Đậu cái AaBb (Vàng, trơn)", pheno: "Hạt vàng, vỏ trơn" },
        { id: "Aabb", label: "Đậu cái Aabb (Vàng, nhăn)", pheno: "Hạt vàng, vỏ nhăn" },
        { id: "aaBb", label: "Đậu cái aaBb (Xanh, trơn)", pheno: "Hạt xanh, vỏ trơn" },
        { id: "aabb", label: "Đậu cái aabb (Xanh, nhăn)", pheno: "Hạt xanh, vỏ nhăn" }
      ],
      maleOptions: [
        { id: "AaBb", label: "Đậu đực AaBb (Vàng, trơn)", pheno: "Hạt vàng, vỏ trơn" },
        { id: "Aabb", label: "Đậu đực Aabb (Vàng, nhăn)", pheno: "Hạt vàng, vỏ nhăn" },
        { id: "aaBb", label: "Đậu đực aaBb (Xanh, trơn)", pheno: "Hạt xanh, vỏ trơn" },
        { id: "aabb", label: "Đậu đực aabb (Xanh, nhăn)", pheno: "Hạt xanh, vỏ nhăn" }
      ]
    },
    epistasis: {
      name: "Tương tác bổ sung (9 : 7)",
      desc: "Phải có đồng thời cả 2 alen trội A và B (A-B-) mới tổng hợp được sắc tố hoa đỏ; thiếu một trong hai (A-bb, aaB-, aabb) cho hoa trắng.",
      femaleOptions: [
        { id: "AaBb", label: "Cây cái AaBb (Hoa đỏ)", pheno: "Hoa đỏ thắm" },
        { id: "AAbb", label: "Cây cái AAbb (Hoa trắng)", pheno: "Hoa trắng thuần" },
        { id: "aaBB", label: "Cây cái aaBB (Hoa trắng)", pheno: "Hoa trắng thuần" },
        { id: "Aabb", label: "Cây cái Aabb (Hoa trắng)", pheno: "Hoa trắng" },
        { id: "aaBb", label: "Cây cái aaBb (Hoa trắng)", pheno: "Hoa trắng" }
      ],
      maleOptions: [
        { id: "AaBb", label: "Cây đực AaBb (Hoa đỏ)", pheno: "Hoa đỏ thắm" },
        { id: "AAbb", label: "Cây đực AAbb (Hoa trắng)", pheno: "Hoa trắng thuần" },
        { id: "aaBB", label: "Cây đực aaBB (Hoa trắng)", pheno: "Hoa trắng thuần" },
        { id: "Aabb", label: "Cây đực Aabb (Hoa trắng)", pheno: "Hoa trắng" },
        { id: "aaBb", label: "Cây đực aaBb (Hoa trắng)", pheno: "Hoa trắng" }
      ]
    },
    morgan: {
      name: "Liên kết & Hoán vị gene (Morgan)",
      desc: "Hai gene B (xám/đen), V (dài/cụt) cùng nằm trên 1 NST. Chọn kiểu liên kết đồng (BV/bv) hoặc đối (Bv/bV) và chỉnh tần số hoán vị f (%)!",
      femaleOptions: [
        { id: "BV/bv", label: "Ruồi cái BV/bv (Liên kết đồng)", pheno: "Thân xám, cánh dài" },
        { id: "Bv/bV", label: "Ruồi cái Bv/bV (Liên kết đối)", pheno: "Thân xám, cánh dài" }
      ],
      maleOptions: [
        { id: "bv/bv", label: "Ruồi đực bv/bv (Lai phân tích)", pheno: "Thân đen, cánh cụt" }
      ]
    },
    correns: {
      name: "Di truyền ngoài nhân (Correns)",
      desc: "Gene màu lá nằm trên DNA lục lạp trong tế bào chất noãn mẹ. Hãy thử đổi vai trò Bố và Mẹ (lai thuận ↔ lai nghịch) để thấy đời con luôn theo dòng Mẹ!",
      femaleOptions: [
        { id: "green", label: "Mẹ Lá xanh [Lục lạp xanh]", pheno: "Cành lá xanh toàn phần" },
        { id: "white", label: "Mẹ Lá trắng [Lục lạp đột biến]", pheno: "Cành lá trắng toàn phần" },
        { id: "variegated", label: "Mẹ Lá đốm [Xanh + Trắng]", pheno: "Cành lá đốm trắng" }
      ],
      maleOptions: [
        { id: "green", label: "Hạt phấn Lá xanh", pheno: "Lá xanh" },
        { id: "white", label: "Hạt phấn Lá trắng", pheno: "Lá trắng" },
        { id: "variegated", label: "Hạt phấn Lá đốm", pheno: "Lá đốm" }
      ]
    }
  },

  // =========================================================================
  // 4. DỮ LIỆU 4 BƯỚC DNA TÁI TỔ HỢP
  // =========================================================================
  RDNA_STEPS: [
    { step: 1, id: "extract", label: "1. Tách chiết DNA tế bào cho & Plasmid thể truyền", icon: "🧪" },
    { step: 2, id: "restrict", label: "2. Cắt cùng loại Enzyme giới hạn (Restriction Enzyme)", icon: "✂️" },
    { step: 3, id: "ligase", label: "3. Gắn nối tạo DNA tái tổ hợp nhờ Enzyme DNA Ligase", icon: "🔗" },
    { step: 4, id: "transform", label: "4. Biến nạp (CaCl₂ / Xung điện) vào vi khuẩn tạo GMO", icon: "🦠" }
  ],

  // =========================================================================
  // 5. DỮ LIỆU KIỂM ĐỊNH HARDY–WEINBERG (QUẦN THỂ NGẪU PHỐI)
  // =========================================================================
  HW_POPULATIONS: [
    {
      id: "hw_1",
      name: "Đàn Cừu Bông Đồng Cỏ (N = 1.000 cá thể)",
      counts: { AA: 360, Aa: 480, aa: 160 },
      isEquilibrium: true,
      explanation: "p(A) = 0,36 + 0,48/2 = 0,60; q(a) = 0,40. Kiểm tra: p² = 0,36 (360), 2pq = 0,48 (480), q² = 0,16 (160) → Khớp hoàn toàn với trạng thái cân bằng Hardy–Weinberg!"
    },
    {
      id: "hw_2",
      name: "Đàn Bọ Cánh Cứng Rừng Tre (N = 1.000 cá thể)",
      counts: { AA: 400, Aa: 200, aa: 400 },
      isEquilibrium: false,
      explanation: "p(A) = 0,40 + 0,20/2 = 0,50; q(a) = 0,50. Nếu cân bằng phải là 0,25 AA : 0,50 Aa : 0,25 aa (250 : 500 : 250). Tỉ lệ dị hợp thực tế quá thấp (tự phối / giao phối gần) → KHÔNG cân bằng!"
    },
    {
      id: "hw_3",
      name: "Đàn Cá Koi Hồ Sen (N = 1.000 cá thể)",
      counts: { AA: 490, Aa: 420, aa: 90 },
      isEquilibrium: true,
      explanation: "p(A) = 0,49 + 0,42/2 = 0,70; q(a) = 0,30. Kiểm tra: p² = 0,49 (490), 2pq = 0,42 (420), q² = 0,09 (90) → Đạt cân bằng Hardy–Weinberg!"
    }
  ],

  // =========================================================================
  // 6. DỮ LIỆU BIO-SCANNER (KÍNH LÚP X-RAY GIẢI PHẪU SINH HỌC)
  // =========================================================================
  SCANNER_PROFILES: {
    hydrangea: {
      title: "Cẩm Tú Cầu Thủy Canh (Hydrangea macrophylla)",
      genotype: "AA bb (Gene sắc tố Anthocyanin nhạy Al³⁺)",
      digestiveType: "Sinh vật tự dưỡng quang hợp — Không có cơ quan tiêu hóa; tổng hợp glucose tại lục lạp (pha sáng + chu trình Calvin).",
      anatomyTitle: "Mạch gỗ (Xylem) & Mạch rây (Phloem)",
      anatomyNote: "Mạch gỗ gồm quản bào & mạch ống (tế bào chết hóa gỗ) vận chuyển nước + ion khoáng (N, P, K, Mg, Al³⁺) một chiều từ rễ lên hoa nhờ động lực thoát hơi nước. Mạch rây (tế bào sống) dẫn đường sucrose hai chiều.",
      hasECG: false,
      hasXylem: true
    },
    koi: {
      title: "Cá Koi Nhật (Cyprinus rubrofuscus)",
      genotype: "2n = 100 • Kiểu gene vảy ánh kim (RrKk)",
      digestiveType: "Ống tiêu hóa hoàn chỉnh (Miệng → Thực quản → Ruột dài hấp thụ, không có dạ dày thật như động vật có vú; khác hẳn Túi tiêu hóa chỉ có 1 lỗ ở ruột khoang).",
      anatomyTitle: "Hệ tuần hoàn đơn & Mang đối lưu",
      anatomyNote: "Tim 2 ngăn (1 tâm nhĩ, 1 tâm thất) bơm máu giàu CO₂ qua động mạch mang lên phiến mang trao đổi O₂ trực tiếp với nước (tuần hoàn đơn), sau đó đi nuôi cơ thể.",
      hasECG: true,
      hasXylem: false
    },
    beetle: {
      title: "Bọ Cánh Cứng Rừng (Dynastinae)",
      genotype: "XX / XY • Gene sừng trội (Hh)",
      digestiveType: "Ống tiêu hóa phân hóa 3 phần (Ruột trước nghiền thức ăn, ruột giữa tiết enzyme tiêu hóa chính, ruột sau tái hấp thu nước & bài tiết qua ống Malpighi).",
      anatomyTitle: "Hệ ống khí & Tuần hoàn hở",
      anatomyNote: "Trao đổi khí trực tiếp qua mạng lưới ống khí phân nhánh tận tế bào (không qua máu); tim hình ống đẩy huyết tương vào xoang cơ thể (hệ tuần hoàn hở).",
      hasECG: true,
      hasXylem: false
    },
    sheep: {
      title: "Cừu Bông Đồng Cỏ (Ovis aries)",
      genotype: "2n = 54 • Bộ lông trắng trội (Ww)",
      digestiveType: "Ống tiêu hóa thú ăn thực vật nhai lại (Dạ dày 4 túi: dạ cỏ, dạ tổ ong, dạ lá sách, dạ múi khế; phân biệt với Túi tiêu hóa nội bào + ngoại bào ở thủy tức).",
      anatomyTitle: "Hệ tuần hoàn kép & Phổi phế nang",
      anatomyNote: "Tim 4 ngăn hoàn chỉnh tách biệt máu giàu O₂ và máu giàu CO₂ qua 2 vòng tuần hoàn (nhỏ qua phổi, lớn nuôi cơ thể); hệ thần kinh giao cảm/đối giao cảm điều hòa nhịp tim.",
      hasECG: true,
      hasXylem: false
    }
  },

  // =========================================================================
  // 7. CẤP BẬC NHÀ SINH HỌC BIOVALLEY (ĐỘNG LỰC TÍCH LŨY RP)
  // =========================================================================
  RESEARCH_RANKS: [
    { minRP: 0, title: "🌱 Tập sự Sinh học", nextRP: 80 },
    { minRP: 80, title: "🔬 Nghiên cứu viên", nextRP: 200 },
    { minRP: 200, title: "🧬 Chuyên gia HSG", nextRP: 360 },
    { minRP: 360, title: "🏆 Viện sĩ BioValley", nextRP: 500 }
  ]
};
