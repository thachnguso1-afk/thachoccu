/**
 * NGÂN HÀNG 200 CÂU HỎI TRẮC NGHIỆM 4 LỰA CHỌN (Câu 001 – Câu 200)
 * Nguồn: NGÂN HÀNG 500 CÂU HỎI HSG SINH HỌC THPT | BẮC NINH 2026–2027
 * Giữ nguyên mã câu gốc, chương, độ khó [Vận dụng | HSG | HSG tỉnh] và tiêu đề chuyên đề.
 */
(function () {
  function pad3(n) {
    return String(n).padStart(3, "0");
  }

  function packMcq(rawList) {
    return rawList.map(function (r) {
      var num = r[0];
      var chapter = r[1];
      return {
        id: "BN_" + pad3(num),
        code: "Câu " + pad3(num),
        num: num,
        chapter: chapter,
        topic: chapter === "di_truyen" ? "12" : "11",
        difficulty: r[2],
        category: r[3],
        domain: r[4],
        format: "mcq",
        question: r[5],
        options: r[6],
        correctIndex: r[7],
        explanation: r[8]
      };
    });
  }

  // Tuple: [num, chapter, difficulty, category, domain, question, [A,B,C,D], correctIndex, explanation]
  var RAW_MCQ = [
    // =========================================================================
    // CHƯƠNG 1. THỰC VẬT (45 câu)
    // =========================================================================
    [1, "thuc_vat", "Vận dụng", "Nước và khoáng ở thực vật", "water_mineral",
      "Khi tế bào lông hút đặt trong dung dịch có thế nước thấp hơn dịch bào, hiện tượng có khả năng xảy ra đầu tiên là gì?",
      ["Nước đi vào tế bào làm tế bào trương lên.", "Nước đi ra khỏi tế bào, tế bào giảm sức trương.", "Ion khoáng khuếch tán đồng loạt ra ngoài.", "Thành tế bào bị phân giải ngay lập tức."],
      1, "Nước di chuyển theo gradien thế nước; môi trường ưu trương làm tế bào mất nước."],

    [2, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Một cây được tưới dung dịch muối đậm đặc và nhanh chóng héo dù đất còn ẩm. Giải thích phù hợp nhất là gì?",
      ["Muối làm tăng thế nước của dung dịch đất.", "Dung dịch đất có thế nước thấp, cản trở hút nước và có thể kéo nước khỏi tế bào rễ.", "Muối làm mạch rây ngừng vận chuyển đường ngay lập tức.", "Ion Na+ thay thế hoàn toàn mọi phân tử nước trong đất."],
      1, "Đất ẩm không đồng nghĩa rễ hút được nước; chênh lệch thế nước mới quyết định chiều vận động của nước."],

    [3, "thuc_vat", "Vận dụng", "Nước và khoáng ở thực vật", "water_mineral",
      "Vai trò nào sau đây của nước gắn trực tiếp với việc duy trì hình dạng và độ cứng của mô non?",
      ["Làm dung môi cho mọi lipid.", "Tạo sức trương của tế bào.", "Cung cấp toàn bộ carbon để tổng hợp glucose.", "Thay thế vai trò của thành tế bào."],
      1, "Nước tạo sức trương, góp phần duy trì trạng thái căng của mô thực vật."],

    [4, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Trong điều kiện đất thiếu oxygen kéo dài, rễ cây thường giảm hấp thụ ion khoáng chủ động. Nguyên nhân trực tiếp nhất là gì?",
      ["Thiếu oxygen làm giảm hô hấp tế bào, giảm ATP cung cấp cho vận chuyển chủ động.", "Thiếu oxygen làm tăng quang phân li nước ở rễ.", "Mạch gỗ biến thành mạch rây.", "Lông hút chuyển thành khí khổng."],
      0, "Vận chuyển chủ động cần năng lượng; ngập úng gây thiếu oxygen và hạn chế hô hấp rễ."],

    [5, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Một chất tan được hấp thụ vào tế bào lông hút ngược chiều gradien nồng độ. Cơ chế phù hợp là",
      ["khuếch tán đơn giản qua lớp phospholipid.", "vận chuyển chủ động qua protein màng, cần năng lượng trực tiếp hoặc gián tiếp.", "thẩm thấu qua thành tế bào.", "dòng khối do thoát hơi nước ở lá."],
      1, "Hấp thụ ngược gradien nồng độ cần protein vận chuyển và năng lượng."],

    [6, "thuc_vat", "Vận dụng", "Nước và khoáng ở thực vật", "water_mineral",
      "Dòng mạch gỗ chủ yếu vận chuyển",
      ["saccharose từ lá đến rễ.", "nước và ion khoáng từ rễ lên các cơ quan phía trên.", "protein từ hạt đến lá.", "oxygen từ lá đến tế bào rễ."],
      1, "Mạch gỗ vận chuyển nước và khoáng; mạch rây chủ yếu vận chuyển chất hữu cơ."],

    [7, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Cắt ngang một thân cây đang thoát hơi nước, dòng nước trong mạch gỗ vẫn có thể được duy trì chủ yếu nhờ",
      ["lực hút do thoát hơi nước ở lá kết hợp lực liên kết – bám của cột nước.", "sự co bóp chủ động của tế bào mạch gỗ.", "ATP được thủy phân trực tiếp trong lòng mạch gỗ.", "áp suất khí quyển đẩy nước từ lá xuống rễ."],
      0, "Thoát hơi nước tạo sức hút; liên kết giữa các phân tử nước và lực bám thành mạch duy trì cột nước."],

    [8, "thuc_vat", "HSG tỉnh", "Nước và khoáng ở thực vật", "water_mineral",
      "Trong một ngày khô nóng, cây vẫn có thể duy trì dòng mạch gỗ khi thoát hơi nước giảm mạnh nhờ yếu tố nào hỗ trợ đáng kể?",
      ["Lực đẩy của rễ do áp suất rễ, cùng lực liên kết – bám trong cột nước.", "Sự vận chuyển chủ động của đường trong mạch rây.", "Sự đóng khí khổng làm tăng lực hút của lá.", "Sự phân giải cellulose ở mạch gỗ."],
      0, "Áp suất rễ và lực liên kết – bám là các động lực hỗ trợ vận chuyển nước."],

    [9, "thuc_vat", "Vận dụng", "Nước và khoáng ở thực vật", "water_mineral",
      "Một vòng vỏ thân bị bóc bỏ nhưng phần gỗ vẫn còn. Sau một thời gian, chất hữu cơ có xu hướng tích lũy ở phía trên vết bóc vì",
      ["mạch gỗ bị tắc hoàn toàn.", "dòng mạch rây vận chuyển chất hữu cơ bị gián đoạn.", "nước không thể đi qua phần gỗ.", "khí khổng tập trung ở thân."],
      1, "Bóc vỏ làm đứt phần libe/mạch rây, cản trở vận chuyển chất hữu cơ xuống dưới."],

    [10, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Nếu độ ẩm không khí giảm nhưng ánh sáng và nguồn nước đất không đổi, phản ứng thường gặp của cây là",
      ["thoát hơi nước có xu hướng tăng, sau đó khí khổng có thể đóng nếu mất nước quá mức.", "thoát hơi nước giảm ngay vì không khí khô.", "mạch rây đổi chiều vận chuyển.", "rễ ngừng hấp thụ mọi ion khoáng."],
      0, "Không khí khô làm tăng chênh lệch hơi nước; cây có thể đóng khí khổng để hạn chế mất nước."],

    [11, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Khi tế bào khí khổng mất nước, hai tế bào khí khổng thường",
      ["tăng sức trương và mở rộng lỗ khí.", "giảm sức trương, làm lỗ khí khép lại.", "phân chia nhanh để đóng lỗ khí.", "chuyển hóa thành tế bào biểu bì."],
      1, "Độ mở khí khổng phụ thuộc sức trương của tế bào khí khổng."],

    [12, "thuc_vat", "Vận dụng", "Nước và khoáng ở thực vật", "water_mineral",
      "Nguyên tố nào thường được xếp vào nhóm đa lượng đối với thực vật?",
      ["Molybdenum.", "Boron.", "Nitrogen.", "Zinc."],
      2, "Nitrogen là nguyên tố đa lượng; các nguyên tố còn lại là vi lượng."],

    [13, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Một cây có lá vàng nhạt, sinh trưởng còi cọc và giảm tổng hợp protein. Thiếu nguyên tố nào là giả thuyết hợp lí cần kiểm tra trước?",
      ["Nitrogen.", "Copper.", "Molybdenum.", "Chlorine."],
      0, "Nitrogen tham gia cấu tạo amino acid, protein và chlorophyll; thiếu N thường gây vàng lá và còi cọc."],

    [14, "thuc_vat", "Vận dụng", "Nước và khoáng ở thực vật", "water_mineral",
      "Nitrogen trong đất được cây hấp thụ chủ yếu dưới dạng",
      ["N2 tự do và protein nguyên vẹn.", "nitrate (NO3-) và ammonium (NH4+).", "NO và N2O mà thôi.", "amino acid của mọi sinh vật đất."],
      1, "Cây hấp thụ nitrogen vô cơ chủ yếu dưới dạng nitrate và ammonium."],

    [15, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Sau khi nitrate được rễ hấp thụ, cây cần biến đổi nitrate trước khi dùng nitrogen để tổng hợp amino acid. Bước cốt lõi là",
      ["khử nitrate thành nitrite rồi ammonium.", "oxi hóa nitrate thành N2.", "chuyển nitrate trực tiếp thành cellulose.", "khử nitrate thành oxygen."],
      0, "Nitrate được khử qua nitrite thành ammonium, sau đó đồng hóa vào hợp chất hữu cơ."],

    [16, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Một ruộng được bón nhiều phân nitrogen ngay trước đợt mưa lớn. Nguy cơ môi trường đáng chú ý nhất là",
      ["tăng cố định CO2 trong khí quyển.", "rửa trôi nitrate, gây ô nhiễm nguồn nước và phú dưỡng.", "giảm hoàn toàn hoạt động vi sinh vật.", "làm đất không còn chứa oxygen vĩnh viễn."],
      1, "Nitrate dễ bị rửa trôi; dư thừa dinh dưỡng có thể gây phú dưỡng."],

    [19, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Trong canh tác, tưới nước vào sáng sớm hoặc chiều mát thường có lợi hơn giữa trưa nắng gắt vì",
      ["giảm thất thoát nước do bốc hơi và hạn chế sốc nhiệt cho cây.", "làm cây không cần hấp thụ khoáng.", "khiến quang hợp dừng vĩnh viễn.", "làm nitrogen trong lá chuyển thành oxygen."],
      0, "Thời điểm tưới ảnh hưởng hiệu quả sử dụng nước và nguy cơ mất nước nhanh."],

    [20, "thuc_vat", "HSG tỉnh", "Nước và khoáng ở thực vật", "water_mineral",
      "Một giống cây chịu mặn tốt thường có lợi thế sinh lí nào?",
      ["Không cần điều hòa ion và cân bằng nước.", "Hạn chế độc ion, điều chỉnh áp suất thẩm thấu và duy trì trạng thái nước tế bào.", "Mở khí khổng liên tục trong mọi điều kiện.", "Ngừng hoàn toàn quang hợp khi nồng độ muối tăng."],
      1, "Chịu mặn liên quan điều hòa ion, tích lũy chất tan tương thích và cân bằng nước."],

    [21, "thuc_vat", "Vận dụng", "Quang hợp", "photosynthesis",
      "Sản phẩm trực tiếp của pha chuyển năng lượng ánh sáng thành năng lượng hóa học được nêu trong khung chương trình là",
      ["ATP và NADPH.", "glucose và oxygen mà thôi.", "pyruvate và lactate.", "urea và ammonia."],
      0, "Pha sáng tạo ATP và NADPH cung cấp năng lượng, lực khử cho đồng hóa carbon."],

    [22, "thuc_vat", "HSG", "Quang hợp", "photosynthesis",
      "Vai trò trực tiếp của sắc tố quang hợp là",
      ["hấp thụ năng lượng ánh sáng ở những bước sóng phù hợp.", "tạo nitrogen từ khí quyển.", "thủy phân protein thành amino acid.", "vận chuyển saccharose trong mạch rây."],
      0, "Sắc tố hấp thụ photon và truyền năng lượng đến trung tâm phản ứng."],

    [23, "thuc_vat", "Vận dụng", "Quang hợp", "photosynthesis",
      "Khi cường độ ánh sáng còn thấp và các yếu tố khác không giới hạn, tăng cường độ ánh sáng thường làm",
      ["cường độ quang hợp tăng.", "cường độ quang hợp giảm về 0.", "hô hấp tế bào ngừng hoàn toàn.", "khí khổng mất khả năng điều tiết."],
      0, "Ánh sáng là nhân tố giới hạn ở vùng cường độ thấp."],

    [24, "thuc_vat", "HSG", "Quang hợp", "photosynthesis",
      "Khi CO2 là nhân tố giới hạn, tăng nồng độ CO2 trong một khoảng thích hợp thường làm",
      ["cường độ quang hợp tăng đến khi nhân tố khác trở thành giới hạn.", "cường độ quang hợp tăng vô hạn.", "cường độ quang hợp không thể thay đổi.", "cây chuyển sang hô hấp lên men."],
      0, "Đáp ứng quang hợp có giới hạn và đạt bão hòa; các nhân tố cùng chi phối."],

    [25, "thuc_vat", "HSG", "Quang hợp", "photosynthesis",
      "Một cây C4 có lợi thế so với cây C3 trong điều kiện nóng, ánh sáng mạnh và CO2 thấp chủ yếu vì",
      ["cơ chế tập trung CO2 giúp hạn chế quang hô hấp.", "cây C4 không cần ATP.", "cây C4 không có khí khổng.", "cây C4 chỉ hô hấp kị khí."],
      0, "Con đường C4 tập trung CO2 quanh Rubisco, giảm quang hô hấp trong điều kiện bất lợi."],

    [26, "thuc_vat", "HSG tỉnh", "Quang hợp", "photosynthesis",
      "Đặc điểm thích nghi nổi bật của thực vật CAM trong môi trường khô hạn là",
      ["mở khí khổng chủ yếu ban đêm để nhận CO2, hạn chế mất nước ban ngày.", "mở khí khổng liên tục ban ngày.", "không cần cố định carbon.", "chỉ quang hợp khi ngập nước."],
      0, "CAM tách biệt thời gian hấp thụ CO2 và chu trình Calvin, tiết kiệm nước."],

    [27, "thuc_vat", "HSG", "Quang hợp", "photosynthesis",
      "Một thí nghiệm che tối một phần lá, sau đó chiếu sáng và thử tinh bột bằng iodine. Phần lá nào thường cho màu xanh tím?",
      ["Phần lá được chiếu sáng và có điều kiện tạo tinh bột.", "Phần bị che tối hoàn toàn.", "Toàn bộ lá bất kể xử lí.", "Chỉ phần gân lá đã loại bỏ diệp lục."],
      0, "Tinh bột tích lũy ở phần lá có quang hợp; iodine cho màu xanh tím với tinh bột."],

    [28, "thuc_vat", "HSG", "Quang hợp", "photosynthesis",
      "Để chứng minh oxygen giải phóng trong quang hợp có nguồn gốc từ nước, lập luận thực nghiệm hiện đại phù hợp là",
      ["dùng đồng vị oxygen đánh dấu trong nước và theo dõi oxygen giải phóng.", "đo màu lá sau khi tưới đường.", "bọc rễ bằng giấy đen.", "đo nồng độ nitrogen trong đất."],
      0, "Thí nghiệm đồng vị đánh dấu cho phép xác định nguồn nguyên tử oxygen."],

    [29, "thuc_vat", "Vận dụng", "Quang hợp", "photosynthesis",
      "Tăng mật độ trồng quá cao có thể làm năng suất từng cây giảm vì",
      ["các cây cạnh tranh ánh sáng, nước và khoáng; quang hợp cá thể có thể bị hạn chế.", "mỗi lá hấp thụ được nhiều ánh sáng hơn vô hạn.", "nồng độ CO2 trong khí quyển bằng 0.", "hô hấp ở cây bị loại bỏ."],
      0, "Mật độ quá dày làm tăng cạnh tranh và giảm hiệu quả khai thác nguồn lực."],

    [30, "thuc_vat", "HSG", "Quang hợp", "photosynthesis",
      "Một nhà kính bổ sung CO2 nhưng năng suất không tăng. Kết luận hợp lí nhất là",
      ["CO2 không phải nhân tố giới hạn duy nhất; ánh sáng, nhiệt độ, nước hoặc khoáng có thể đang giới hạn.", "CO2 không tham gia quang hợp.", "cây trong nhà kính không có lục lạp.", "bổ sung CO2 luôn làm giảm quang hợp."],
      0, "Quang hợp bị chi phối đồng thời bởi nhiều nhân tố."],

    [31, "thuc_vat", "HSG tỉnh", "Quang hợp", "photosynthesis",
      "Số liệu ghi nhận cường độ quang hợp tăng khi nhiệt độ tăng từ thấp lên tối ưu, nhưng giảm khi nhiệt độ vượt tối ưu. Cách giải thích phù hợp là",
      ["nhiệt độ ảnh hưởng hoạt tính enzyme; quá cao có thể làm rối loạn cấu trúc và hoạt động sinh lí.", "nhiệt độ chỉ tác động đến màu sắc lá.", "nhiệt độ càng cao thì mọi enzyme hoạt động càng nhanh.", "nhiệt độ không liên quan quang hợp."],
      0, "Các phản ứng enzyme có khoảng nhiệt độ tối ưu; nhiệt độ quá cao gây bất lợi."],

    [32, "thuc_vat", "HSG", "Quang hợp", "photosynthesis",
      "Một lô cây có diện tích lá tăng nhưng năng suất thu hoạch không tăng tương ứng. Nguyên nhân có thể là",
      ["chất đồng hóa bị tiêu hao cho hô hấp, sinh trưởng không phải cơ quan thu hoạch hoặc yếu tố khác giới hạn.", "mọi sản phẩm quang hợp luôn được chuyển hết thành hạt.", "diện tích lá không liên quan quang hợp.", "cây không hô hấp khi trưởng thành."],
      0, "Năng suất kinh tế phụ thuộc phân bố sản phẩm quang hợp và chi phí hô hấp."],

    [33, "thuc_vat", "Vận dụng", "Hô hấp thực vật", "plant_respiration",
      "Vai trò cơ bản của hô hấp tế bào ở thực vật là",
      ["giải phóng năng lượng từ chất hữu cơ và tạo ATP cho hoạt động sống.", "tổng hợp glucose từ CO2 và nước nhờ ánh sáng.", "tạo ánh sáng cho lục lạp.", "chỉ làm mất nước qua lá."],
      0, "Hô hấp phân giải chất hữu cơ, giải phóng năng lượng và tạo ATP."],

    [34, "thuc_vat", "HSG", "Hô hấp thực vật", "plant_respiration",
      "Hạt giống cần bảo quản khô và mát chủ yếu để",
      ["giảm cường độ hô hấp, hạn chế tiêu hao chất dự trữ và giảm hư hỏng.", "tăng quang hợp trong hạt.", "kích thích nảy mầm nhanh.", "làm tăng tốc độ phân giải tinh bột."],
      0, "Độ ẩm và nhiệt độ thấp thích hợp giúp giảm hô hấp và hoạt động vi sinh vật."],

    [35, "thuc_vat", "HSG", "Hô hấp thực vật", "plant_respiration",
      "Cây trồng trong đất ngập úng lâu ngày dễ chết vì",
      ["rễ thiếu oxygen, hô hấp hiếu khí giảm và thiếu ATP cho hoạt động sống.", "lá không thể hấp thụ ánh sáng.", "mạch rây vận chuyển nước quá nhanh.", "tế bào rễ sản xuất quá nhiều chlorophyll."],
      0, "Đất ngập nước hạn chế khuếch tán oxygen đến rễ."],

    [36, "thuc_vat", "HSG tỉnh", "Hô hấp thực vật", "plant_respiration",
      "Một hạt nảy mầm được đặt trong bình kín có chất hấp thụ CO2; nếu nhiệt độ được giữ ổn định, sự giảm thể tích khí chủ yếu phản ánh",
      ["oxygen bị tiêu thụ trong hô hấp.", "CO2 tăng lên trong bình.", "hạt hấp thụ ánh sáng.", "nước bị quang phân li."],
      0, "Khi CO2 sinh ra bị hấp thụ, thay đổi thể tích khí phản ánh lượng oxygen tiêu thụ."],

    [37, "thuc_vat", "HSG", "Hô hấp thực vật", "plant_respiration",
      "Nếu ức chế mạnh chuỗi truyền electron hô hấp ở ty thể, hệ quả trực tiếp có khả năng là",
      ["giảm phosphoryl hóa oxy hóa và giảm tạo ATP hiếu khí.", "tăng tổng hợp ATP ở ty thể.", "pha sáng ngừng tức thời trong lục lạp.", "DNA nhân bị dịch mã ngoài ribosome."],
      0, "Chuỗi truyền electron tạo gradient proton cho tổng hợp ATP."],

    [38, "thuc_vat", "HSG", "Hô hấp thực vật", "plant_respiration",
      "Khi nhiệt độ tăng trong giới hạn sinh lí, cường độ hô hấp thường tăng do",
      ["tốc độ các phản ứng enzyme tăng đến gần mức tối ưu.", "mọi enzyme bị biến tính ngay lập tức.", "oxygen trong không khí biến thành glucose.", "tế bào ngừng trao đổi chất."],
      0, "Nhiệt độ ảnh hưởng động học phản ứng enzyme; quá cao mới gây ức chế."],

    [39, "thuc_vat", "HSG tỉnh", "Quang hợp – hô hấp", "photosynthesis",
      "Trong cùng một mô lá được chiếu sáng, nếu tốc độ quang hợp lớn hơn tốc độ hô hấp, cân bằng trao đổi khí ròng thường là",
      ["hấp thụ CO2 và thải O2.", "hấp thụ O2 và thải CO2.", "không trao đổi khí.", "chỉ thải nitrogen."],
      0, "Quang hợp ròng lớn hơn hô hấp làm CO2 được hấp thụ và O2 được giải phóng."],

    [40, "thuc_vat", "HSG", "Quang hợp – hô hấp", "photosynthesis",
      "Vì sao không thể xem quang hợp và hô hấp là hai quá trình triệt tiêu hoàn toàn nhau?",
      ["Chúng khác nhau về cơ chế, vị trí, điều kiện, vai trò; sản phẩm của quá trình này có thể là nguyên liệu cho quá trình kia.", "Chúng chỉ diễn ra ở hai loài khác nhau.", "Hô hấp không liên quan chất hữu cơ.", "Quang hợp chỉ xảy ra ở động vật."],
      0, "Hai quá trình liên hệ vật chất và năng lượng nhưng không đơn giản là phản ứng đảo ngược trực tiếp."],

    [177, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Hiện tượng ứ giọt ở mép lá vào sáng sớm thường liên quan trực tiếp đến",
      ["áp suất rễ đẩy nước lên và nước thoát ra qua thủy khổng.", "sự đóng khí khổng làm nước hóa thành tinh bột.", "mạch rây vận chuyển đường ra ngoài lá.", "quang phân li nước trong lục lạp."],
      0, "Áp suất rễ có thể đẩy dịch xylem ra ngoài qua thủy khổng khi thoát hơi thấp."],

    [178, "thuc_vat", "HSG tỉnh", "Nước và khoáng ở thực vật", "water_mineral",
      "Nếu một tế bào thực vật có thế nước -0,7 MPa được đặt trong dung dịch -0,3 MPa, xu hướng ban đầu của nước là",
      ["đi từ dung dịch vào tế bào.", "đi từ tế bào ra dung dịch.", "không có sự vận động của nước.", "đi theo chiều ngược lại do thành tế bào."],
      0, "Thế nước cao hơn ở dung dịch (-0,3) nên nước đi vào tế bào có thế nước thấp hơn."],

    [179, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Một cây bị thiếu magnesium nhưng được cung cấp đủ nitrogen. Chức năng nào vẫn có thể bị ảnh hưởng trực tiếp?",
      ["Hoạt động của chlorophyll và nhiều enzyme liên quan quang hợp.", "Cấu tạo cellulose chỉ có nitrogen.", "Sự bắt cặp A-T trong DNA.", "Sự hình thành mạch rây từ protein."],
      0, "Magnesium là thành phần trung tâm của phân tử chlorophyll và tham gia hoạt hóa enzyme."],

    [180, "thuc_vat", "HSG", "Nước và khoáng ở thực vật", "water_mineral",
      "Cây thiếu phosphorus thường có thể giảm sinh trưởng vì phosphorus tham gia",
      ["ATP, acid nucleic và các hợp chất phosphoryl hóa.", "cấu tạo trực tiếp phân tử chlorophyll ở trung tâm.", "tạo thành cellulose duy nhất.", "tổng hợp oxygen từ nitrogen."],
      0, "P có vai trò trong ATP, nucleotide và chuyển hóa năng lượng."],

    [181, "thuc_vat", "HSG", "Quang hợp", "photosynthesis",
      "Ở thực vật C3, khi nhiệt độ cao và CO2 thấp, quang hô hấp có xu hướng tăng. Nguyên nhân là",
      ["Rubisco tăng phản ứng oxygen hóa RuBP khi tỉ lệ O2/CO2 tại vị trí enzyme cao.", "cây C3 không có Rubisco.", "khí khổng luôn đóng hoàn toàn nên không có ánh sáng.", "oxygen bị chuyển thành nitrogen."],
      0, "Quang hô hấp tăng khi Rubisco hoạt động oxygenase nhiều hơn."],

    [182, "thuc_vat", "HSG tỉnh", "Quang hợp", "photosynthesis",
      "Một thí nghiệm dùng đồng vị 18O đánh dấu trong nước, phát hiện oxygen giải phóng từ quang hợp mang dấu 18O. Kết luận phù hợp là",
      ["oxygen giải phóng trong quang hợp có nguồn từ nước.", "carbon dioxide là nguồn trực tiếp của oxygen giải phóng.", "nitrogen không khí chuyển thành oxygen.", "ATP tự phân giải tạo toàn bộ oxygen."],
      0, "Quang phân li nước ở pha sáng tạo oxygen phân tử."],

    [183, "thuc_vat", "HSG", "Hô hấp thực vật", "plant_respiration",
      "Nếu tế bào thực vật thiếu oxygen kéo dài, quá trình nào có thể được duy trì ở mức giới hạn nhưng hiệu suất thu ATP thấp hơn?",
      ["Đường phân kết hợp lên men.", "Chuỗi truyền electron hiếu khí bình thường.", "Quang phân li nước trong tối.", "Dịch mã trong nhân."],
      0, "Đường phân có thể diễn ra khi thiếu O2; lên men tái sinh NAD+ nhưng tạo ít ATP."],

    // =========================================================================
    // CHƯƠNG 2. ĐỘNG VẬT (36 câu)
    // =========================================================================
    [46, "dong_vat", "Vận dụng", "Dinh dưỡng và tiêu hóa động vật", "animal_digestion",
      "Trình tự khái quát của quá trình dinh dưỡng ở động vật là",
      ["hấp thu – lấy thức ăn – đồng hóa – tiêu hóa.", "lấy thức ăn – tiêu hóa – hấp thu – đồng hóa.", "tiêu hóa – đồng hóa – lấy thức ăn – hấp thu.", "đồng hóa – bài tiết – tiêu hóa – lấy thức ăn."],
      1, "Đây là trình tự các khâu được nêu trong khung chương trình."],

    [47, "dong_vat", "Vận dụng", "Dinh dưỡng và tiêu hóa động vật", "animal_digestion",
      "Động vật chưa có cơ quan tiêu hóa thường tiêu hóa thức ăn bằng cách",
      ["tiêu hóa nội bào trong không bào tiêu hóa.", "tiêu hóa ngoại bào trong ruột dài.", "lọc thức ăn qua phổi.", "phân giải thức ăn trong mạch máu."],
      0, "Động vật đơn giản chưa có cơ quan tiêu hóa thực hiện tiêu hóa nội bào."],

    [48, "dong_vat", "HSG", "Dinh dưỡng và tiêu hóa động vật", "animal_digestion",
      "Ưu thế của ống tiêu hóa so với túi tiêu hóa là",
      ["thức ăn di chuyển một chiều, các vùng có thể chuyên hóa chức năng.", "không cần enzyme tiêu hóa.", "chỉ tiêu hóa nội bào.", "không có khả năng hấp thu chất dinh dưỡng."],
      0, "Ống tiêu hóa có tính chuyên hóa cao và dòng thức ăn một chiều."],

    [49, "dong_vat", "HSG", "Dinh dưỡng và tiêu hóa động vật", "animal_digestion",
      "Một cá thể bị giảm diện tích hấp thu ở ruột non. Hậu quả trực tiếp dễ dự đoán nhất là",
      ["giảm hiệu quả hấp thu chất dinh dưỡng.", "tăng hấp thu mọi chất.", "tăng trao đổi khí qua da.", "tim ngừng phát nhịp tự động."],
      0, "Diện tích bề mặt hấp thu ảnh hưởng hiệu quả hấp thu dinh dưỡng."],

    [50, "dong_vat", "HSG tỉnh", "Dinh dưỡng và tiêu hóa động vật", "animal_digestion",
      "Để kiểm tra giả thuyết enzyme X phân giải một loại thức ăn, thiết kế phù hợp nhất là",
      ["so sánh mẫu có enzyme X hoạt động với mẫu đối chứng không có enzyme hoặc enzyme đã bất hoạt, giữ điều kiện khác như nhau.", "thay đổi cả nhiệt độ, pH và loại thức ăn cùng lúc.", "chỉ quan sát màu thức ăn trước thí nghiệm.", "dùng hai loài khác nhau và không đối chứng."],
      0, "Cần kiểm soát biến, có đối chứng và chỉ thay đổi yếu tố cần khảo sát."],

    [51, "dong_vat", "Vận dụng", "Hô hấp và trao đổi khí động vật", "animal_respiration",
      "Bề mặt trao đổi khí hiệu quả thường có đặc điểm",
      ["diện tích nhỏ, dày và khô.", "diện tích lớn, mỏng, ẩm và có tưới máu hoặc dòng môi trường phù hợp.", "không tiếp xúc với môi trường.", "không duy trì chênh lệch nồng độ khí."],
      1, "Diện tích lớn, bề mặt mỏng ẩm và duy trì gradien khuếch tán giúp trao đổi khí."],

    [52, "dong_vat", "Vận dụng", "Hô hấp và trao đổi khí động vật", "animal_respiration",
      "Ở côn trùng, hệ thống ống khí đưa oxygen đến tế bào chủ yếu bằng",
      ["mạng ống khí phân nhánh.", "máu vận chuyển oxygen như ở người.", "mang.", "bóng khí trong xương."],
      0, "Hệ ống khí phân nhánh đưa khí đến gần tế bào."],

    [53, "dong_vat", "HSG", "Hô hấp và trao đổi khí động vật", "animal_respiration",
      "Cá cần dòng nước liên tục qua mang vì",
      ["nước mang oxygen hòa tan và duy trì chênh lệch nồng độ khí giữa nước và máu.", "mang chỉ hoạt động khi khô.", "oxygen trong nước không khuếch tán.", "cá không có hệ tuần hoàn."],
      0, "Dòng nước qua mang đảm bảo nguồn oxygen và gradien khuếch tán."],

    [54, "dong_vat", "HSG", "Hô hấp và trao đổi khí động vật", "animal_respiration",
      "Ếch thường cần môi trường ẩm vì trao đổi khí qua da phụ thuộc vào",
      ["bề mặt da ẩm để khí hòa tan và khuếch tán.", "lông mao trên da.", "mạch rây dưới da.", "sự đóng mở khí khổng."],
      0, "Trao đổi khí qua da cần bề mặt ẩm."],

    [55, "dong_vat", "HSG tỉnh", "Hô hấp và trao đổi khí động vật", "animal_respiration",
      "Trong ao nuôi mật độ cá cao, sục khí có tác dụng quan trọng nhất là",
      ["tăng oxygen hòa tan, hỗ trợ hô hấp của cá và sinh vật trong ao.", "loại bỏ hoàn toàn nitrogen khỏi nước.", "thay thế thức ăn cho cá.", "làm cá ngừng hô hấp tế bào."],
      0, "Sục khí tăng trao đổi khí giữa nước và không khí."],

    [56, "dong_vat", "HSG", "Hô hấp và trao đổi khí động vật", "animal_respiration",
      "Khi vận động mạnh, nhu cầu oxygen của cơ thể tăng. Đáp ứng phối hợp hợp lí là",
      ["tăng thông khí và tăng hoạt động tuần hoàn để vận chuyển khí.", "giảm nhịp thở và giảm cung lượng tim.", "ngừng trao đổi khí ở phổi.", "đóng toàn bộ mao mạch."],
      0, "Thông khí và tuần hoàn tăng để đáp ứng nhu cầu chuyển hóa."],

    [57, "dong_vat", "Vận dụng", "Vận chuyển các chất ở động vật", "animal_circulation",
      "Hệ tuần hoàn hở có đặc điểm cơ bản là",
      ["dịch tuần hoàn luôn nằm kín trong hệ mạch.", "dịch tuần hoàn tràn vào khoang cơ thể và tiếp xúc trực tiếp với cơ quan.", "không có tim.", "chỉ có ở động vật có xương sống."],
      1, "Trong hệ tuần hoàn hở, dịch tuần hoàn rời mạch và tắm các cơ quan."],

    [58, "dong_vat", "Vận dụng", "Vận chuyển các chất ở động vật", "animal_circulation",
      "Hệ tuần hoàn kín khác hệ tuần hoàn hở ở điểm",
      ["máu luôn lưu thông trong hệ mạch.", "không có sự trao đổi chất với tế bào.", "không có tim hoặc cơ quan bơm.", "máu không chứa tế bào."],
      0, "Hệ tuần hoàn kín duy trì máu trong hệ mạch."],

    [59, "dong_vat", "HSG", "Vận chuyển các chất ở động vật", "animal_circulation",
      "Trong tuần hoàn kép, máu đi qua tim hai lần trong một vòng tuần hoàn. Ý nghĩa nổi bật là",
      ["có thể duy trì áp lực phù hợp cho vòng tuần hoàn phổi và vòng tuần hoàn cơ thể.", "máu không cần trao đổi khí.", "mọi cơ quan nhận máu có cùng áp lực tuyệt đối.", "tim không cần van."],
      0, "Tuần hoàn kép giúp tách hai vòng và tối ưu áp lực vận chuyển."],

    [60, "dong_vat", "HSG", "Vận chuyển các chất ở động vật", "animal_circulation",
      "Thành tâm thất trái của người dày hơn thành tâm thất phải chủ yếu vì",
      ["tâm thất trái bơm máu vào vòng tuần hoàn lớn với áp lực cao hơn.", "tâm thất trái nhận máu từ tĩnh mạch chủ.", "tâm thất phải bơm máu đến toàn cơ thể.", "tâm thất trái không co bóp."],
      0, "Tâm thất trái cần lực co bóp lớn để đẩy máu đi khắp cơ thể."],

    [61, "dong_vat", "HSG", "Vận chuyển các chất ở động vật", "animal_circulation",
      "Tính tự động của tim là khả năng",
      ["tự phát xung nhịp nhờ hệ phát nhịp của tim.", "chỉ co khi có xung thần kinh từ não truyền trực tiếp.", "tạo hormone tiêu hóa.", "tự thay đổi nhóm máu."],
      0, "Các tế bào phát nhịp có khả năng tự phát xung điện."],

    [62, "dong_vat", "HSG", "Vận chuyển các chất ở động vật", "animal_circulation",
      "Khi một người đứng lên đột ngột, phản xạ điều hòa tim mạch có thể làm nhịp tim tăng để",
      ["duy trì huyết áp và tưới máu não.", "làm giảm hoàn toàn lưu lượng máu.", "ngừng dẫn truyền tim.", "tăng hấp thu chất dinh dưỡng ở ruột."],
      0, "Điều hòa thần kinh – thể dịch giúp ổn định huyết áp khi tư thế thay đổi."],

    [63, "dong_vat", "HSG tỉnh", "Vận chuyển các chất ở động vật", "animal_circulation",
      "Trong hệ mạch, vận tốc máu thường nhỏ nhất ở mao mạch. Điều này có lợi vì",
      ["tạo điều kiện trao đổi chất giữa máu và tế bào.", "làm máu không tiếp xúc thành mạch.", "ngăn khuếch tán oxygen.", "tăng áp lực lên thành mao mạch đến mức cực đại."],
      0, "Tổng tiết diện mao mạch lớn làm vận tốc chậm, thuận lợi trao đổi."],

    [64, "dong_vat", "HSG", "Vận chuyển các chất ở động vật", "animal_circulation",
      "Huyết áp giảm dần từ động mạch đến mao mạch và tĩnh mạch chủ yếu do",
      ["ma sát và sức cản của hệ mạch làm tiêu hao năng lượng dòng máu.", "tim bơm máu ngược chiều.", "máu tự tạo thêm năng lượng khi đi trong tĩnh mạch.", "mao mạch có thành dày nhất."],
      0, "Sức cản mạch làm áp lực giảm dần theo chiều dòng máu."],

    [65, "dong_vat", "HSG", "Vận chuyển các chất ở động vật", "animal_circulation",
      "Một người có huyết áp tăng kéo dài. Hậu quả lâu dài có thể liên quan đến",
      ["tăng gánh cho tim và tổn thương thành mạch, cơ quan đích.", "tăng hiệu quả lọc thận vô hạn.", "giảm mọi nguy cơ tim mạch.", "tim không cần điều hòa hoạt động."],
      0, "Tăng huyết áp mạn tính làm tăng nguy cơ tổn thương tim mạch và cơ quan."],

    [66, "dong_vat", "Vận dụng", "Miễn dịch ở động vật", "animal_immunity",
      "Miễn dịch không đặc hiệu khác miễn dịch đặc hiệu ở điểm",
      ["phản ứng không hướng tới một kháng nguyên đặc hiệu duy nhất và có tính sẵn có.", "chỉ xuất hiện sau tiêm vaccine.", "luôn cần tế bào nhớ đặc hiệu.", "chỉ do kháng thể đảm nhiệm."],
      0, "Miễn dịch bẩm sinh phản ứng nhanh, ít đặc hiệu hơn miễn dịch thích ứng."],

    [67, "dong_vat", "HSG", "Miễn dịch ở động vật", "animal_immunity",
      "Tiêm vaccine có thể bảo vệ cơ thể về sau chủ yếu nhờ",
      ["kích thích hệ miễn dịch hình thành đáp ứng đặc hiệu và tế bào nhớ.", "tiêu diệt ngay mọi mầm bệnh ngoài cơ thể.", "thay thế hoàn toàn hàng rào da.", "làm cơ thể không bao giờ nhiễm bất kì tác nhân nào."],
      0, "Vaccine tạo trí nhớ miễn dịch, giúp đáp ứng nhanh và mạnh hơn khi gặp lại kháng nguyên."],

    [68, "dong_vat", "HSG", "Miễn dịch ở động vật", "animal_immunity",
      "Dị ứng với một chất thường liên quan đến",
      ["phản ứng miễn dịch quá mức với chất thường không gây hại ở đa số người.", "thiếu hoàn toàn tế bào miễn dịch.", "sự ngừng hoạt động của mọi kháng thể.", "đột biến luôn xảy ra ở mọi tế bào."],
      0, "Dị ứng là đáp ứng miễn dịch quá mẫn với dị nguyên."],

    [69, "dong_vat", "HSG tỉnh", "Miễn dịch ở động vật", "animal_immunity",
      "HIV làm suy giảm miễn dịch chủ yếu vì virus",
      ["tấn công và làm suy giảm tế bào lympho T hỗ trợ, ảnh hưởng phối hợp đáp ứng miễn dịch.", "phá hủy hồng cầu bằng cách kết tủa hemoglobin.", "chỉ sinh sản trong tế bào cơ tim.", "làm tăng vô hạn số lượng tế bào nhớ."],
      0, "HIV tác động đến tế bào T CD4+, làm suy yếu điều phối miễn dịch."],

    [70, "dong_vat", "HSG", "Miễn dịch ở động vật", "animal_immunity",
      "Một bệnh tự miễn xảy ra khi",
      ["hệ miễn dịch nhận diện và tấn công nhầm thành phần của cơ thể.", "cơ thể không có kháng nguyên.", "mọi vi khuẩn đều bị tiêu diệt trước khi tiếp xúc.", "thận ngừng lọc máu."],
      0, "Bệnh tự miễn do mất dung nạp miễn dịch với thành phần bản thân."],

    [71, "dong_vat", "Vận dụng", "Bài tiết và cân bằng nội môi", "animal_homeostasis",
      "Vai trò nổi bật của thận trong cân bằng nội môi là",
      ["lọc máu, tạo nước tiểu và điều chỉnh nước, ion cùng một số chất hòa tan.", "tổng hợp toàn bộ protein huyết tương.", "trao đổi khí trực tiếp với môi trường.", "tạo mật để tiêu hóa lipid."],
      0, "Thận có vai trò bài tiết và điều hòa thành phần dịch cơ thể."],

    [72, "dong_vat", "HSG", "Bài tiết và cân bằng nội môi", "animal_homeostasis",
      "Khi cơ thể mất nhiều nước, phản ứng điều hòa phù hợp thường là",
      ["tăng giữ nước ở thận và tăng cảm giác khát.", "tăng bài xuất nước tiểu loãng.", "giảm tái hấp thu nước tối đa.", "ngừng điều hòa nội môi."],
      0, "Cơ chế điều hòa giúp phục hồi cân bằng nước."],

    [73, "dong_vat", "HSG", "Bài tiết và cân bằng nội môi", "animal_homeostasis",
      "Cân bằng nội môi được duy trì chủ yếu nhờ",
      ["cơ chế điều hòa có phản hồi, phối hợp giữa cơ quan tiếp nhận, trung tâm điều khiển và cơ quan đáp ứng.", "mọi chỉ số luôn bất biến tuyệt đối.", "một cơ quan duy nhất kiểm soát mọi biến số.", "ngừng trao đổi chất với môi trường."],
      0, "Nội môi được duy trì trong giới hạn nhờ cơ chế điều hòa động."],

    [74, "dong_vat", "HSG tỉnh", "Bài tiết và cân bằng nội môi", "animal_homeostasis",
      "Một kết quả xét nghiệm cho thấy glucose máu tăng rõ sau thời gian dài. Kết luận khoa học thận trọng nhất là",
      ["cần đối chiếu thời điểm lấy mẫu, điều kiện xét nghiệm và các chỉ số liên quan để đánh giá rối loạn điều hòa glucose.", "chắc chắn thận đã ngừng lọc.", "chắc chắn người đó không có hormone điều hòa đường huyết.", "không cần kiểm tra lại."],
      0, "Một chỉ số đơn lẻ cần được đặt trong bối cảnh lâm sàng và xét nghiệm phù hợp."],

    [75, "dong_vat", "Vận dụng", "Sinh lí động vật – ứng dụng", "animal_health",
      "Hút thuốc lá gây hại cho hệ hô hấp chủ yếu vì",
      ["các chất trong khói thuốc gây tổn thương đường hô hấp, cản trở làm sạch và ảnh hưởng trao đổi khí.", "làm phổi tạo thêm phế nang khỏe mạnh.", "tăng oxygen trong máu vô hạn.", "làm miễn dịch đặc hiệu mạnh hơn."],
      0, "Khói thuốc gây viêm, tổn thương biểu mô và giảm chức năng hô hấp."],

    [76, "dong_vat", "HSG", "Sinh lí động vật – ứng dụng", "animal_health",
      "Vận động thể lực đều đặn hỗ trợ hệ tuần hoàn vì",
      ["tăng khả năng hoạt động của tim mạch và cải thiện điều hòa tuần hoàn.", "làm tim mất tính tự động.", "loại bỏ nhu cầu oxygen của cơ.", "ngăn mọi bệnh di truyền."],
      0, "Tập luyện thích hợp cải thiện thể lực tim mạch và sức khỏe toàn thân."],

    [185, "dong_vat", "HSG", "Dinh dưỡng và tiêu hóa động vật", "animal_digestion",
      "Động vật có ống tiêu hóa có thể tiêu hóa thức ăn hiệu quả hơn túi tiêu hóa vì",
      ["các đoạn ống tiêu hóa chuyên hóa và thức ăn di chuyển theo một chiều.", "thức ăn luôn tiếp xúc trực tiếp với mọi tế bào.", "không cần enzyme.", "không cần quá trình hấp thu."],
      0, "Sự chuyên hóa giúp tiêu hóa, hấp thu và vận chuyển chất hiệu quả."],

    [186, "dong_vat", "HSG", "Hô hấp và trao đổi khí động vật", "animal_respiration",
      "Nếu diện tích bề mặt trao đổi khí giảm đáng kể nhưng nhu cầu chuyển hóa không đổi, hệ quả dự đoán là",
      ["khả năng khuếch tán khí giảm, có nguy cơ thiếu oxygen ở mô.", "oxygen khuếch tán nhanh hơn.", "không ảnh hưởng hô hấp.", "máu tạo thêm oxygen."],
      0, "Diện tích bề mặt là yếu tố quyết định tốc độ khuếch tán khí."],

    [187, "dong_vat", "HSG tỉnh", "Vận chuyển các chất ở động vật", "animal_circulation",
      "Trong cùng một hệ mạch, nơi có tổng tiết diện lớn nhất thường có",
      ["vận tốc dòng máu nhỏ hơn, nếu lưu lượng tổng không đổi.", "vận tốc lớn nhất bắt buộc.", "huyết áp không đổi tuyệt đối.", "không có sự trao đổi chất."],
      0, "Vận tốc dòng tỉ lệ nghịch với tổng tiết diện khi lưu lượng được bảo toàn."],

    [188, "dong_vat", "HSG", "Miễn dịch ở động vật", "animal_immunity",
      "Đáp ứng miễn dịch thứ cấp thường nhanh và mạnh hơn đáp ứng lần đầu do",
      ["tế bào nhớ đặc hiệu đã được hình thành từ lần tiếp xúc trước.", "cơ thể không cần nhận diện kháng nguyên.", "mọi tế bào miễn dịch đều tăng không đặc hiệu.", "kháng nguyên không còn tồn tại."],
      0, "Trí nhớ miễn dịch giúp đáp ứng thứ cấp hiệu quả hơn."],

    [189, "dong_vat", "HSG", "Bài tiết và cân bằng nội môi", "animal_homeostasis",
      "Khi pH máu lệch khỏi khoảng sinh lí, cơ thể có thể phối hợp điều chỉnh qua",
      ["hệ đệm hóa học, hô hấp và thận.", "mạch rây và khí khổng.", "chỉ hoạt động của cơ xương.", "quang hợp ở hồng cầu."],
      0, "Cân bằng acid-base được điều hòa bởi đệm, phổi và thận."],

    // =========================================================================
    // CHƯƠNG 3. PHÂN BÓN VÀ NÔNG NGHIỆP SẠCH (8 câu)
    // =========================================================================
    [17, "phan_bon", "HSG tỉnh", "Nước và khoáng ở thực vật", "fertilizer_clean_ag",
      "Một thí nghiệm trồng cây thủy canh có bốn nghiệm thức chỉ khác nhau về nồng độ N, P, K. Để kết luận riêng vai trò của N, thiết kế tốt nhất là",
      ["thay đổi đồng thời N, P và K.", "giữ P, K và các điều kiện khác như nhau, chỉ thay đổi N.", "dùng các giống cây khác nhau cho mỗi nghiệm thức.", "không cần nghiệm thức đối chứng."],
      1, "Thí nghiệm một biến độc lập cần kiểm soát các biến còn lại."],

    [18, "phan_bon", "Vận dụng", "Nước và khoáng ở thực vật", "fertilizer_clean_ag",
      "Bón phân quá đậm đặc sát rễ non có thể làm cây héo vì",
      ["dung dịch đất trở nên ưu trương, gây khó hút nước hoặc mất nước ở tế bào rễ.", "phân bón biến thành chất diệp lục.", "áp suất rễ tăng vô hạn.", "mạch gỗ chuyển thành mạch rây."],
      0, "Nồng độ muối cao làm giảm thế nước của dung dịch đất."],

    [41, "phan_bon", "Vận dụng", "Dinh dưỡng khoáng – nông nghiệp sạch", "fertilizer_clean_ag",
      "Nguyên tắc bón phân hợp lí cần xét đến yếu tố nào?",
      ["Chỉ xét giá phân bón.", "Loại cây, giai đoạn sinh trưởng, lượng cần thiết, thời vụ và điều kiện đất.", "Chỉ bón một loại phân cho mọi cây.", "Bón càng nhiều càng tốt."],
      1, "Nhu cầu khoáng thay đổi theo loài, giai đoạn và môi trường."],

    [42, "phan_bon", "HSG", "Dinh dưỡng khoáng – nông nghiệp sạch", "fertilizer_clean_ag",
      "Trong thủy canh, vì sao cần kiểm soát thành phần và nồng độ dung dịch dinh dưỡng?",
      ["Rễ tiếp xúc trực tiếp dung dịch; sai lệch nồng độ hoặc tỉ lệ ion có thể gây thiếu, thừa và mất cân bằng hấp thụ.", "Cây thủy canh không cần oxygen.", "Dung dịch thay thế hoàn toàn ánh sáng.", "Nồng độ muối không ảnh hưởng thế nước."],
      0, "Thủy canh yêu cầu dung dịch cân đối, phù hợp nhu cầu và trạng thái thẩm thấu."],

    [43, "phan_bon", "HSG tỉnh", "Dinh dưỡng khoáng – nông nghiệp sạch", "fertilizer_clean_ag",
      "Một mô hình canh tác giảm thất thoát phân bón ra môi trường nhưng vẫn đảm bảo năng suất nên ưu tiên",
      ["bón đúng loại, đúng liều, đúng lúc, đúng cách và theo dõi nhu cầu cây.", "bón lượng lớn trước mùa mưa.", "trộn mọi loại phân mà không đo liều lượng.", "tăng phân bón bất kể kết quả phân tích đất."],
      0, "Sử dụng phân bón hợp lí tăng hiệu quả hấp thu và giảm ô nhiễm."],

    [44, "phan_bon", "HSG", "Dinh dưỡng khoáng – nông nghiệp sạch", "fertilizer_clean_ag",
      "Để đánh giá tác động của một loại phân bón lên sinh trưởng cây, nhóm nghiên cứu nên",
      ["bố trí đối chứng không bón và nghiệm thức bón, lặp lại, giữ các yếu tố khác đồng nhất.", "chỉ trồng một cây và không ghi số liệu.", "thay đổi đồng thời giống, đất, ánh sáng và phân bón.", "chỉ đo màu lá bằng cảm tính."],
      0, "Đối chứng, lặp lại và kiểm soát biến là yêu cầu cơ bản của thí nghiệm."],

    [45, "phan_bon", "HSG", "Dinh dưỡng khoáng – nông nghiệp sạch", "fertilizer_clean_ag",
      "Một loại phân bón làm chiều cao cây tăng nhưng khối lượng hạt giảm. Kết luận phù hợp nhất là",
      ["chỉ tiêu chiều cao chưa đủ đại diện cho năng suất kinh tế; cần đánh giá phân bố sinh khối và sản phẩm thu hoạch.", "phân bón chắc chắn làm tăng năng suất.", "mọi cây cao hơn đều cho hạt nhiều hơn.", "cần bỏ qua các chỉ tiêu năng suất."],
      0, "Năng suất cần đánh giá đúng bộ phận thu hoạch, không chỉ sinh trưởng sinh dưỡng."],

    [184, "phan_bon", "HSG tỉnh", "Dinh dưỡng khoáng – nông nghiệp sạch", "fertilizer_clean_ag",
      "Khi so sánh hai loại phân bón có hàm lượng nguyên tố dinh dưỡng khác nhau, cách so sánh hợp lí nhất là",
      ["quy đổi lượng từng nguyên tố dinh dưỡng thực tế cung cấp trên cùng diện tích.", "so sánh khối lượng bao phân mà không xét thành phần.", "chỉ so sánh giá mua.", "bón cùng thể tích bất kể nồng độ."],
      0, "Cần so sánh lượng chất dinh dưỡng hữu hiệu được cung cấp."],

    // =========================================================================
    // CHƯƠNG 4. CON NGƯỜI VÀ DI TRUYỀN HỌC (111 câu)
    // =========================================================================
    [77, "di_truyen", "Vận dụng", "DNA và gene", "mol_dna_rna_trans",
      "Tính đặc thù của DNA chủ yếu được quyết định bởi",
      ["trình tự sắp xếp các nucleotide.", "số lượng ribosome trong tế bào.", "tỉ lệ nước trong tế bào chất.", "số lượng màng sinh chất."],
      0, "Trình tự nucleotide lưu giữ thông tin di truyền."],

    [78, "di_truyen", "HSG", "DNA và gene", "mol_dna_rna_trans",
      "Vì sao nguyên tắc bổ sung A–T và G–C có ý nghĩa đối với truyền đạt thông tin di truyền?",
      ["Cho phép mỗi mạch làm khuôn tổng hợp mạch mới bổ sung tương ứng.", "làm DNA không thể bị đột biến.", "giúp DNA trực tiếp tổng hợp protein.", "làm mọi gene có cùng trình tự."],
      0, "Bắt cặp bổ sung là cơ sở sao chép chính xác thông tin."],

    [79, "di_truyen", "HSG", "DNA và gene", "mol_dna_rna_trans",
      "Một phân tử DNA có 1200 cặp nucleotide, trong đó A chiếm 20% tổng số nucleotide. Số nucleotide G của phân tử là",
      ["360.", "480.", "240.", "720."],
      3, "Tổng nucleotide 2400; A=T=480 nên G=C=720."],

    [80, "di_truyen", "HSG", "DNA và gene", "mol_dna_rna_trans",
      "Một DNA mạch kép có 800 cặp nucleotide, trong đó 30% cặp base là A–T. Tổng số liên kết hydrogen là",
      ["1600.", "1840.", "1920.", "2160."],
      3, "Có 240 cặp A–T và 560 cặp G–C: H = 2×240 + 3×560 = 2160."],

    [81, "di_truyen", "HSG", "DNA và gene", "mol_dna_rna_trans",
      "Một gene có 2400 nucleotide trên cả hai mạch. Chiều dài gene xấp xỉ",
      ["408 nm.", "816 nm.", "1200 nm.", "240 nm."],
      0, "Số cặp base 1200; chiều dài 1200×0,34=408 nm."],

    [82, "di_truyen", "HSG tỉnh", "DNA và gene", "mol_dna_rna_trans",
      "Một gene có 900 cặp nucleotide. Sau một lần tái bản hoàn toàn, trong môi trường cung cấp số nucleotide tự do bằng",
      ["900.", "1800.", "2700.", "3600."],
      1, "Một lần tái bản cần tổng hợp hai mạch mới, tương đương 1800 nucleotide."],

    [83, "di_truyen", "HSG", "DNA và gene", "mol_dna_rna_trans",
      "Một phân tử DNA nhân đôi liên tiếp 3 lần trong điều kiện nguyên liệu đầy đủ. Số phân tử DNA con tạo ra là",
      ["3.", "6.", "8.", "16."],
      2, "Sau k lần nhân đôi, số phân tử là 2^k; 2^3=8."],

    [84, "di_truyen", "HSG tỉnh", "DNA và gene", "mol_dna_rna_trans",
      "Một phân tử DNA ban đầu chứa toàn bộ nitrogen nặng (15N), chuyển sang môi trường chỉ có 14N và tái bản bán bảo tồn hai lần. Tỉ lệ phân tử DNA còn chứa một mạch 15N là",
      ["1/2.", "1/4.", "1.", "0."],
      0, "Sau lần 1: 2 phân tử lai; lần 2: 2 lai + 2 nhẹ, nên 1/2 phân tử còn một mạch 15N."],

    [85, "di_truyen", "HSG", "DNA và gene", "mol_dna_rna_trans",
      "Một gene có 20% nucleotide là A. Tỉ lệ nucleotide G của gene là",
      ["20%.", "30%.", "40%.", "60%."],
      1, "A=T=20%, G=C=30%."],

    [86, "di_truyen", "Vận dụng", "RNA và phiên mã", "mol_dna_rna_trans",
      "RNA khác DNA ở đặc điểm cơ bản nào?",
      ["RNA thường có ribose và uracil, thường là mạch đơn.", "RNA luôn có thymine và deoxyribose.", "RNA không có nucleotide.", "RNA chỉ tồn tại trong nhân."],
      0, "RNA có đường ribose và base U thay cho T; nhiều loại RNA có cấu trúc mạch đơn."],

    [87, "di_truyen", "Vận dụng", "RNA và phiên mã", "mol_dna_rna_trans",
      "RNA thông tin (mRNA) có chức năng chính là",
      ["mang thông tin mã hóa từ gene đến ribosome để dịch mã.", "vận chuyển amino acid đến ribosome.", "cấu tạo nên màng sinh chất.", "xúc tác mọi phản ứng trong tế bào."],
      0, "mRNA là khuôn mang các codon trong dịch mã."],

    [88, "di_truyen", "HSG", "RNA và phiên mã", "mol_dna_rna_trans",
      "Nếu mạch khuôn DNA có trình tự 3’-TAC GGA CTT-5’, trình tự mRNA được tổng hợp là",
      ["5’-AUG CCU GAA-3’.", "5’-TAC GGA CTT-3’.", "5’-UAC GGA CUU-3’.", "5’-ATG CCT GAA-3’."],
      0, "mRNA bổ sung, ngược chiều với mạch khuôn; thay T bằng U."],

    [89, "di_truyen", "HSG", "RNA và phiên mã", "mol_dna_rna_trans",
      "Một đột biến ở vùng khởi động làm RNA polymerase khó bám vào DNA. Hậu quả trực tiếp có khả năng là",
      ["giảm hoặc mất phiên mã gene tương ứng.", "thay đổi trình tự amino acid ngay cả khi không tạo mRNA.", "tăng số lượng nhiễm sắc thể.", "làm ribosome tự nhân đôi."],
      0, "Promoter ảnh hưởng khởi đầu phiên mã."],

    [90, "di_truyen", "HSG tỉnh", "RNA và phiên mã", "mol_dna_rna_trans",
      "Phiên mã ngược là quá trình",
      ["tổng hợp DNA dựa trên khuôn RNA.", "tổng hợp protein dựa trên khuôn DNA trực tiếp.", "tổng hợp RNA từ protein.", "nhân đôi ribosome từ amino acid."],
      0, "Reverse transcription tạo DNA từ RNA, điển hình ở retrovirus."],

    [91, "di_truyen", "Vận dụng", "Mã di truyền và dịch mã", "mol_dna_rna_trans",
      "Một codon gồm",
      ["1 nucleotide.", "2 nucleotide.", "3 nucleotide.", "4 nucleotide."],
      2, "Mã di truyền được đọc theo bộ ba nucleotide."],

    [92, "di_truyen", "HSG", "Mã di truyền và dịch mã", "mol_dna_rna_trans",
      "Một mRNA có 300 nucleotide thuộc vùng mã hóa, tính cả codon kết thúc. Số amino acid tối đa của chuỗi polypeptide sơ khai là",
      ["99.", "100.", "101.", "300."],
      0, "100 codon gồm 1 codon kết thúc không mã hóa amino acid, nên tối đa 99 amino acid."],

    [93, "di_truyen", "HSG", "Mã di truyền và dịch mã", "mol_dna_rna_trans",
      "Một đột biến thay thế một nucleotide làm codon mã hóa amino acid đổi thành codon kết thúc. Dạng đột biến ở mức protein có thể là",
      ["đột biến vô nghĩa.", "đột biến đồng nghĩa.", "đột biến dịch khung do thêm nucleotide.", "đảo đoạn nhiễm sắc thể."],
      0, "Codon kết thúc xuất hiện sớm làm dịch mã dừng sớm."],

    [94, "di_truyen", "HSG tỉnh", "Mã di truyền và dịch mã", "mol_dna_rna_trans",
      "Một gene có vùng mã hóa gồm 600 nucleotide trên mRNA, không tính codon kết thúc. Chuỗi polypeptide được tổng hợp có số amino acid là",
      ["100.", "150.", "200.", "600."],
      2, "600/3=200 codon mã hóa amino acid."],

    [95, "di_truyen", "HSG", "Mã di truyền và dịch mã", "mol_dna_rna_trans",
      "Nếu một mRNA bị mất đúng 3 nucleotide liên tiếp trong vùng mã hóa, không làm mất codon kết thúc, hệ quả thường gặp là",
      ["mất một amino acid, khung đọc phía sau được bảo toàn.", "dịch khung toàn bộ các codon phía sau.", "không thể dịch mã.", "tăng thêm một amino acid."],
      0, "Mất bộ ba nguyên vẹn không làm lệch khung đọc."],

    [96, "di_truyen", "HSG", "Mã di truyền và dịch mã", "mol_dna_rna_trans",
      "Một mRNA có trình tự 5’-AUG UUU UGA-3’. Chuỗi polypeptide được tạo ra có",
      ["1 amino acid.", "2 amino acid.", "3 amino acid.", "không có amino acid."],
      1, "AUG mã hóa Met; UUU mã hóa Phe; UGA là codon kết thúc."],

    [97, "di_truyen", "HSG", "Mã di truyền và dịch mã", "mol_dna_rna_trans",
      "Tính thoái hóa của mã di truyền có nghĩa là",
      ["nhiều codon khác nhau có thể cùng mã hóa một amino acid.", "một codon có thể đồng thời mã hóa nhiều amino acid trong cùng điều kiện.", "mọi codon đều là codon kết thúc.", "mã di truyền thay đổi ngẫu nhiên ở mỗi mô."],
      0, "Nhiều codon cùng mã hóa một amino acid tạo tính thoái hóa."],

    [98, "di_truyen", "HSG", "Mã di truyền và dịch mã", "mol_dna_rna_trans",
      "Tính đặc hiệu của mã di truyền được hiểu là",
      ["mỗi codon chỉ mã hóa một loại amino acid hoặc tín hiệu kết thúc trong hệ mã chuẩn.", "một amino acid chỉ có duy nhất một codon.", "một gene chỉ tạo ra một nucleotide.", "ribosome không cần mRNA."],
      0, "Một codon có nghĩa xác định, không đồng thời mã hóa nhiều amino acid."],

    [99, "di_truyen", "Vận dụng", "Điều hòa gene", "gene_regulation",
      "Ý nghĩa chung của điều hòa biểu hiện gene là",
      ["đảm bảo gene được biểu hiện phù hợp nhu cầu, thời điểm và loại tế bào.", "làm mọi gene hoạt động liên tục ở mức tối đa.", "ngăn mọi biến dị di truyền.", "thay thế hoàn toàn quá trình phiên mã."],
      0, "Điều hòa giúp tiết kiệm nguồn lực và chuyên hóa hoạt động tế bào."],

    [100, "di_truyen", "HSG", "Điều hòa gene", "gene_regulation",
      "Trong operon Lac, khi không có lactose (và chất cảm ứng), protein ức chế thường",
      ["gắn vào vùng vận hành, cản trở phiên mã các gene cấu trúc.", "bị phân giải hoàn toàn, làm gene cấu trúc phiên mã mạnh.", "gắn trực tiếp vào ribosome để tổng hợp lactose.", "chuyển gene lac thành gene ngoài nhân."],
      0, "Protein ức chế gắn operator khi không có chất cảm ứng."],

    [101, "di_truyen", "HSG", "Điều hòa gene", "gene_regulation",
      "Khi có chất cảm ứng phù hợp, operon Lac được hoạt hóa chủ yếu vì",
      ["chất cảm ứng làm thay đổi cấu hình protein ức chế, khiến nó giảm khả năng gắn operator.", "chất cảm ứng cắt bỏ toàn bộ promoter.", "RNA polymerase bị phá hủy.", "gene cấu trúc chuyển sang ty thể."],
      0, "Chất cảm ứng làm bất hoạt chức năng gắn DNA của protein ức chế."],

    [102, "di_truyen", "HSG tỉnh", "Điều hòa gene", "gene_regulation",
      "Đột biến làm vùng vận hành không còn khả năng gắn protein ức chế. Dự đoán phù hợp là",
      ["các gene cấu trúc có thể được phiên mã liên tục hơn, kể cả khi không có chất cảm ứng.", "operon không thể phiên mã trong mọi điều kiện.", "protein ức chế không được tổng hợp ở mọi tế bào.", "ribosome ngừng dịch mã toàn bộ protein."],
      0, "Operator mất khả năng gắn chất ức chế dẫn đến biểu hiện cấu thành."],

    [103, "di_truyen", "HSG", "Điều hòa gene", "gene_regulation",
      "Đột biến mất chức năng ở gene mã hóa protein ức chế của operon Lac có thể gây",
      ["biểu hiện gene cấu trúc không còn bị ức chế bình thường.", "tăng khả năng ức chế khi không có lactose.", "mất toàn bộ gene cấu trúc do xóa nhiễm sắc thể.", "thay đổi mã di truyền toàn tế bào."],
      0, "Thiếu protein ức chế làm hệ không kiểm soát âm tính đúng cách."],

    [104, "di_truyen", "HSG tỉnh", "Điều hòa gene", "gene_regulation",
      "Một đột biến ở promoter làm RNA polymerase không nhận diện được vị trí khởi đầu. Khác với đột biến operator, đột biến này thường",
      ["làm giảm phiên mã ngay cả khi protein ức chế không gắn operator.", "chỉ làm protein ức chế mất khả năng gắn operator.", "làm tăng dịch mã mà không ảnh hưởng mRNA.", "chỉ ảnh hưởng cấu trúc ribosome."],
      0, "Promoter cần cho RNA polymerase khởi đầu; operator là vị trí protein điều hòa gắn."],

    [105, "di_truyen", "HSG", "Điều hòa gene", "gene_regulation",
      "Trong một con đường chuyển hóa ở vi khuẩn, sản phẩm cuối ức chế hoạt động enzyme điều hòa ở bước đầu. Đây là ví dụ phù hợp với",
      ["điều hòa ngược (feedback inhibition) ở mức hoạt tính protein.", "đột biến lệch bội.", "trao đổi chéo.", "phiên mã ngược."],
      0, "Sản phẩm cuối có thể ức chế enzyme ở bước đầu để tránh tổng hợp dư thừa."],

    [106, "di_truyen", "HSG", "Điều hòa gene", "gene_regulation",
      "Nếu một gene cấu trúc được phiên mã bình thường nhưng protein không xuất hiện, vị trí có thể bị ảnh hưởng là",
      ["quá trình dịch mã hoặc độ bền mRNA/protein.", "chỉ vùng promoter.", "chỉ quá trình nhân đôi DNA.", "sự phân li nhiễm sắc thể."],
      0, "Có mRNA nhưng không có protein gợi ý vấn đề ở dịch mã hoặc ổn định sản phẩm."],

    [107, "di_truyen", "HSG tỉnh", "Điều hòa gene", "gene_regulation",
      "Hai loại tế bào cùng một cơ thể có bộ gene gần như giống nhau nhưng biểu hiện gene khác nhau chủ yếu do",
      ["các hệ thống điều hòa gene khác nhau được kích hoạt theo loại tế bào.", "mỗi tế bào có mã di truyền hoàn toàn khác nhau.", "mỗi loại tế bào có số nucleotide khác nhau ở tất cả gene.", "tế bào không có RNA."],
      0, "Chuyên hóa tế bào gắn với biểu hiện gene có chọn lọc."],

    [108, "di_truyen", "Vận dụng", "Đột biến gene", "gene_mutation",
      "Đột biến gene là",
      ["biến đổi trong cấu trúc trình tự nucleotide của gene.", "thay đổi số lượng cơ quan của cơ thể.", "mọi biến đổi kiểu hình do môi trường.", "sự trao đổi chất giữa hai tế bào."],
      0, "Đột biến gene làm thay đổi trình tự nucleotide ở gene."],

    [109, "di_truyen", "HSG", "Đột biến gene", "gene_mutation",
      "Thêm hoặc mất một nucleotide trong vùng mã hóa thường nguy hiểm hơn thay thế một nucleotide vì",
      ["có thể làm dịch khung đọc, thay đổi nhiều codon phía sau.", "luôn làm gene dài đúng gấp đôi.", "không ảnh hưởng dịch mã.", "chỉ làm thay đổi một amino acid ở mọi trường hợp."],
      0, "Thêm/mất không theo bội số 3 thường gây dịch khung."],

    [110, "di_truyen", "HSG", "Đột biến gene", "gene_mutation",
      "Một đột biến thay thế nucleotide không làm thay đổi amino acid được gọi là",
      ["đột biến đồng nghĩa.", "đột biến vô nghĩa.", "đột biến lệch bội.", "đột biến đảo đoạn."],
      0, "Codon mới vẫn mã hóa amino acid cũ do tính thoái hóa của mã di truyền."],

    [111, "di_truyen", "HSG tỉnh", "Đột biến gene", "gene_mutation",
      "Đột biến xảy ra ở vùng điều hòa của gene nhưng không đổi trình tự vùng mã hóa có thể gây",
      ["thay đổi mức độ hoặc thời điểm biểu hiện gene.", "luôn không ảnh hưởng kiểu hình.", "chỉ thay đổi số lượng nhiễm sắc thể.", "làm DNA không thể tái bản."],
      0, "Biến đổi trình tự điều hòa có thể ảnh hưởng phiên mã và biểu hiện."],

    [112, "di_truyen", "HSG", "Đột biến gene", "gene_mutation",
      "Đột biến phát sinh ở tế bào sinh dưỡng của cơ thể đa bào thường",
      ["có thể tạo dòng tế bào đột biến trong cơ thể nhưng thường không truyền cho đời sau qua sinh sản hữu tính.", "luôn truyền cho mọi thế hệ con.", "luôn có mặt trong tất cả giao tử.", "không thể ảnh hưởng kiểu hình."],
      0, "Tế bào sinh dưỡng không trực tiếp tạo giao tử trong đa số trường hợp."],

    [113, "di_truyen", "Vận dụng", "Công nghệ gene", "gene_tech_molbio",
      "Công nghệ DNA tái tổ hợp dựa trên nguyên lí cơ bản nào?",
      ["Tạo phân tử DNA mang tổ hợp trình tự DNA từ các nguồn khác nhau.", "chuyển protein thành DNA mà không cần enzyme.", "làm biến mất mọi gene không mong muốn.", "tạo tế bào không có vật chất di truyền."],
      0, "DNA tái tổ hợp kết hợp các đoạn DNA theo mục đích."],

    [114, "di_truyen", "HSG", "Công nghệ gene", "gene_tech_molbio",
      "Vai trò của vector trong chuyển gene là",
      ["đưa đoạn DNA cần chuyển vào tế bào nhận và hỗ trợ duy trì/nhân lên hoặc biểu hiện tùy hệ thống.", "thay thế hoàn toàn gene cần chuyển.", "cắt mọi protein trong tế bào.", "làm tế bào nhận không cần màng."],
      0, "Vector là phương tiện mang và chuyển gene."],

    [115, "di_truyen", "HSG tỉnh", "Công nghệ gene", "gene_tech_molbio",
      "Một tế bào nhận đã tiếp nhận DNA ngoại lai nhưng gene không biểu hiện. Giả thuyết cần xem xét là",
      ["gene có thể thiếu yếu tố điều hòa phù hợp, sai khung đọc hoặc không tương thích hệ biểu hiện.", "mọi DNA ngoại lai luôn biểu hiện.", "tế bào nhận không có nucleotide.", "vector làm DNA tự biến thành protein."],
      0, "Tiếp nhận DNA không đồng nghĩa với biểu hiện gene thành công."],

    [116, "di_truyen", "HSG", "Công nghệ gene", "gene_tech_molbio",
      "Một gene người được biểu hiện trong vi khuẩn tạo protein có thể cần xử lí trình tự trước khi chuyển vì",
      ["vi khuẩn không xử lí intron theo cơ chế cắt nối mRNA như tế bào nhân thực.", "vi khuẩn không có ribosome.", "DNA người không có nucleotide.", "protein người không chứa amino acid."],
      0, "cDNA đã loại intron thường phù hợp hơn cho biểu hiện gene nhân thực trong vi khuẩn."],

    [117, "di_truyen", "HSG tỉnh", "Công nghệ gene", "gene_tech_molbio",
      "Khi đánh giá sản phẩm biến đổi gene, lập luận khoa học tốt nhất là",
      ["đánh giá lợi ích, nguy cơ, tính an toàn, tác động môi trường và yêu cầu quản lí dựa trên bằng chứng.", "khẳng định mọi sản phẩm đều tuyệt đối an toàn hoặc tuyệt đối nguy hiểm.", "chỉ dựa vào cảm xúc cá nhân.", "bỏ qua thử nghiệm và giám sát."],
      0, "Đánh giá cần dựa trên bằng chứng và cân nhắc đa chiều."],

    [118, "di_truyen", "Vận dụng", "Nhiễm sắc thể", "chromosome_mut",
      "Locus là",
      ["vị trí xác định của một gene trên nhiễm sắc thể.", "một loại amino acid.", "đoạn RNA mang codon kết thúc.", "số lượng tế bào trong mô."],
      0, "Mỗi gene có vị trí xác định trên nhiễm sắc thể."],

    [119, "di_truyen", "HSG", "Nhiễm sắc thể", "chromosome_mut",
      "Cấu trúc siêu hiển vi của nhiễm sắc thể nhân thực có ý nghĩa quan trọng vì",
      ["giúp đóng gói DNA dài trong nhân và góp phần điều hòa khả năng tiếp cận DNA.", "làm DNA không thể nhân đôi.", "thay thế trình tự nucleotide.", "biến gene thành protein trực tiếp."],
      0, "DNA liên kết histone và cuộn xoắn theo nhiều mức độ."],

    [120, "di_truyen", "HSG", "Nhiễm sắc thể", "chromosome_mut",
      "Trong nguyên phân, sự phân li đồng đều của nhiễm sắc thể chị em đảm bảo",
      ["hai tế bào con nhận bộ nhiễm sắc thể giống nhau về cơ bản với tế bào mẹ.", "mỗi tế bào con chỉ nhận một nửa số gene.", "các allele luôn bị hoán vị.", "tạo giao tử đơn bội."],
      0, "Nguyên phân duy trì ổn định bộ nhiễm sắc thể qua các thế hệ tế bào."],

    [121, "di_truyen", "HSG", "Nhiễm sắc thể", "chromosome_mut",
      "Giảm phân tạo biến dị tổ hợp chủ yếu nhờ",
      ["phân li độc lập, tổ hợp tự do và trao đổi chéo.", "nhân đôi DNA nhiều lần mà không phân bào.", "sự tổng hợp protein ngẫu nhiên.", "sự thoái hóa của mRNA."],
      0, "Các cơ chế trong giảm phân làm đa dạng tổ hợp allele."],

    [122, "di_truyen", "HSG tỉnh", "Nhiễm sắc thể", "chromosome_mut",
      "Nếu một cặp nhiễm sắc thể tương đồng không phân li ở giảm phân I, các giao tử tạo ra theo mô hình đơn giản có thể là",
      ["hai giao tử n+1 và hai giao tử n-1.", "bốn giao tử bình thường.", "hai giao tử n và hai giao tử 2n.", "bốn giao tử n+1."],
      0, "Không phân li giảm phân I khiến cả hai nhiễm sắc thể tương đồng đi cùng một cực; sau giảm phân II tạo 2 giao tử thừa và 2 giao tử thiếu."],

    [123, "di_truyen", "HSG", "Nhiễm sắc thể", "chromosome_mut",
      "Một tế bào 2n=8 ở kì giữa nguyên phân có",
      ["8 nhiễm sắc thể kép.", "4 nhiễm sắc thể đơn.", "16 cặp nhiễm sắc thể tương đồng.", "8 chromatid đơn."],
      0, "Ở kì giữa nguyên phân, mỗi NST gồm hai chromatid chị em; số NST vẫn là 2n."],

    [124, "di_truyen", "HSG", "Nhiễm sắc thể", "chromosome_mut",
      "Đột biến mất đoạn nhiễm sắc thể thường gây hậu quả đáng kể vì",
      ["làm mất một số gene và có thể gây mất cân bằng liều lượng gene.", "luôn tăng gấp đôi số gene.", "không làm thay đổi vật chất di truyền.", "chỉ ảnh hưởng màu sắc nhiễm sắc thể."],
      0, "Mất đoạn làm thiếu vật chất di truyền."],

    [125, "di_truyen", "HSG", "Nhiễm sắc thể", "chromosome_mut",
      "Lặp đoạn nhiễm sắc thể có thể đóng vai trò trong tiến hóa vì",
      ["tạo thêm bản sao gene có thể tích lũy biến đổi và phân hóa chức năng.", "luôn gây chết ngay.", "làm mất mọi allele trội.", "ngăn hoàn toàn tái tổ hợp."],
      0, "Bản sao gene tạo nguồn nguyên liệu cho tiến hóa gene."],

    [126, "di_truyen", "HSG", "Nhiễm sắc thể", "chromosome_mut",
      "Đảo đoạn nhiễm sắc thể có thể làm giảm khả năng tái tổ hợp hữu hiệu trong vùng đảo ở thể dị hợp vì",
      ["trao đổi chéo trong vùng đảo có thể tạo sản phẩm tái tổ hợp bất lợi hoặc khó tồn tại.", "đảo đoạn làm mất toàn bộ gene.", "nhiễm sắc thể không thể nhân đôi.", "các allele đổi thành codon kết thúc."],
      0, "Cấu trúc đảo đoạn ảnh hưởng sự bắt cặp và sản phẩm trao đổi chéo."],

    [127, "di_truyen", "HSG tỉnh", "Nhiễm sắc thể", "chromosome_mut",
      "Một cá thể có 2n+1 nhiễm sắc thể được gọi là",
      ["thể ba.", "thể một.", "thể tứ bội.", "thể đơn bội."],
      0, "2n+1 là thể ba (trisomy)."],

    [128, "di_truyen", "HSG", "Nhiễm sắc thể", "chromosome_mut",
      "Một cá thể có bộ NST 3n được xếp vào dạng",
      ["đa bội lẻ.", "lệch bội.", "đơn bội.", "thể một."],
      0, "3n là thể tam bội, thuộc đa bội lẻ."],

    [129, "di_truyen", "HSG", "Nhiễm sắc thể", "chromosome_mut",
      "Đa bội ở thực vật có thể có lợi trong chọn giống vì",
      ["có thể làm tăng kích thước cơ quan và tạo dạng quả không hạt ở một số tổ hợp.", "luôn làm giảm kích thước tế bào.", "không thể sống ở thực vật.", "không ảnh hưởng sinh trưởng."],
      0, "Đa bội có ứng dụng trong tạo giống, tùy loài và kiểu đa bội."],

    [130, "di_truyen", "Vận dụng", "Mendel và xác suất", "mendel_prob",
      "Phép lai Aa × Aa với trội hoàn toàn cho tỉ lệ kiểu hình ở đời con là",
      ["1 trội : 1 lặn.", "3 trội : 1 lặn.", "1 trội : 2 trung gian : 1 lặn.", "100% lặn."],
      1, "Tỉ lệ kiểu hình 3:1 khi hai cơ thể dị hợp tự thụ/phối."],

    [131, "di_truyen", "HSG", "Mendel và xác suất", "mendel_prob",
      "Trong phép lai AaBb × AaBb, xác suất đời con có kiểu gene aabb là",
      ["1/4.", "1/8.", "1/16.", "3/16."],
      2, "P(aa)=1/4 và P(bb)=1/4; độc lập nên 1/16."],

    [132, "di_truyen", "HSG", "Mendel và xác suất", "mendel_prob",
      "Phép lai AaBb × aabb (các gene phân li độc lập, trội hoàn toàn) cho tỉ lệ kiểu hình",
      ["1:1:1:1.", "9:3:3:1.", "3:1.", "1:2:1."],
      0, "Cơ thể dị hợp tạo bốn loại giao tử bằng nhau; lai phân tích cho bốn kiểu hình bằng nhau."],

    [133, "di_truyen", "HSG tỉnh", "Mendel và xác suất", "mendel_prob",
      "Một cặp bố mẹ đều dị hợp Aa, xác suất sinh đúng hai con liên tiếp đều biểu hiện tính trạng lặn là",
      ["1/4.", "1/8.", "1/16.", "3/16."],
      2, "Mỗi con có xác suất aa=1/4; hai lần độc lập: 1/16."],

    [134, "di_truyen", "HSG", "Mendel và xác suất", "mendel_prob",
      "Hai gene phân li độc lập, mỗi gene trội hoàn toàn. Phép lai AaBb × AaBb, xác suất kiểu hình trội cả hai tính trạng là",
      ["9/16.", "3/16.", "1/16.", "12/16."],
      0, "P(A-)=3/4; P(B-)=3/4; tích bằng 9/16."],

    [135, "di_truyen", "HSG", "Mendel và xác suất", "mendel_prob",
      "Khi sản phẩm của hai gene tương tác bổ sung, kiểu hình chỉ xuất hiện khi có ít nhất một allele trội ở cả hai locus. Lai AaBb × AaBb cho tỉ lệ kiểu hình có tính trạng là",
      ["9/16.", "7/16.", "3/16.", "1/16."],
      0, "Chỉ A-B- có kiểu hình, chiếm 9/16."],

    [136, "di_truyen", "HSG tỉnh", "Mendel và xác suất", "mendel_prob",
      "Trong phép lai AaBb × AaBb, xác suất đời con có đúng một locus đồng hợp trội (AA hoặc BB), còn locus kia không đồng hợp trội, là",
      ["1/4.", "3/8.", "1/2.", "9/16."],
      1, "Trường hợp AA và B khác BB: 1/4×3/4; trường hợp BB và A khác AA: 3/4×1/4; tổng 3/8."],

    [137, "di_truyen", "HSG", "Mendel và xác suất", "mendel_prob",
      "Một cá thể có kiểu hình trội chưa biết kiểu gene. Phép lai phù hợp nhất để xác định kiểu gene là",
      ["lai phân tích với cá thể đồng hợp lặn.", "lai với cá thể đồng hợp trội.", "tự thụ nhưng chỉ xét một con.", "lai với cá thể cùng kiểu hình không rõ kiểu gene."],
      0, "Lai phân tích phân biệt kiểu gene đồng hợp trội và dị hợp."],

    [138, "di_truyen", "HSG", "Mendel và xác suất", "mendel_prob",
      "Ở phép lai Aa × Aa, biết một con có kiểu hình trội. Xác suất con đó dị hợp là",
      ["1/3.", "1/2.", "2/3.", "3/4."],
      2, "Trong nhóm kiểu hình trội (AA:Aa=1:2), xác suất Aa là 2/3."],

    [139, "di_truyen", "HSG tỉnh", "Mendel và xác suất", "mendel_prob",
      "Một tính trạng do gene có hai allele trội không hoàn toàn. Lai Aa × Aa, tỉ lệ kiểu hình đời con là",
      ["3:1.", "1:2:1.", "1:1.", "9:3:3:1."],
      1, "Trội không hoàn toàn tạo ba kiểu hình tương ứng ba kiểu gene."],

    [140, "di_truyen", "Vận dụng", "Morgan và liên kết gene", "morgan_linkage",
      "Liên kết gene hoàn toàn xảy ra khi",
      ["các gene cùng nằm trên một nhiễm sắc thể và không có trao đổi chéo giữa chúng trong giảm phân.", "các gene nằm trên các nhiễm sắc thể khác nhau.", "mọi gene đều phân li độc lập.", "các allele cùng locus tách khỏi nhau ở nguyên phân."],
      0, "Gene cùng NST có xu hướng di truyền cùng nhau nếu không tái tổ hợp."],

    [141, "di_truyen", "HSG", "Morgan và liên kết gene", "morgan_linkage",
      "Cơ sở tế bào học của hoán vị gene là",
      ["trao đổi chéo giữa các chromatid không chị em của cặp NST tương đồng trong giảm phân.", "nhân đôi DNA ở kì trung gian.", "phân li chromatid trong nguyên phân.", "đột biến gene ở mọi giao tử."],
      0, "Trao đổi chéo tạo chromatid tái tổ hợp."],

    [142, "di_truyen", "HSG", "Morgan và liên kết gene", "morgan_linkage",
      "Một cơ thể có kiểu gene AB/ab, tần số hoán vị gene 20%. Tỉ lệ mỗi loại giao tử liên kết AB và ab là",
      ["10%.", "20%.", "40%.", "50%."],
      2, "Tổng giao tử liên kết 80%, mỗi loại 40%; tái tổ hợp mỗi loại 10%."],

    [143, "di_truyen", "HSG tỉnh", "Morgan và liên kết gene", "morgan_linkage",
      "Phép lai phân tích cá thể AB/ab, tần số hoán vị 12%. Tỉ lệ kiểu hình tái tổ hợp ở đời con là",
      ["6%.", "12%.", "24%.", "44%."],
      1, "Lai phân tích phản ánh trực tiếp tỉ lệ giao tử tái tổ hợp; tổng 12%."],

    [144, "di_truyen", "HSG", "Morgan và liên kết gene", "morgan_linkage",
      "Trong phép lai phân tích, đời con có 4 nhóm kiểu hình với tần số 41%, 39%, 11%, 9%. Tần số hoán vị gene là",
      ["10%.", "20%.", "41%.", "80%."],
      1, "Hai nhóm ít phổ biến là tái tổ hợp; 11+9=20%."],

    [145, "di_truyen", "HSG tỉnh", "Morgan và liên kết gene", "morgan_linkage",
      "Nếu khoảng cách bản đồ giữa hai gene là 8 cM, tần số tái tổ hợp ước tính trong phép lai phù hợp là",
      ["4%.", "8%.", "16%.", "50%."],
      1, "Trong khoảng cách ngắn, 1 cM xấp xỉ 1% tái tổ hợp."],

    [146, "di_truyen", "HSG", "Morgan và liên kết gene", "morgan_linkage",
      "Một phép lai cho nhóm kiểu hình bố mẹ chiếm đa số. Cách suy luận hợp lí nhất là",
      ["có thể các gene liên kết và nhóm bố mẹ ít chịu tái tổ hợp hơn.", "các gene chắc chắn nằm trên hai NST khác nhau.", "không có giảm phân.", "mọi giao tử đều đột biến."],
      0, "Nhóm kiểu hình bố mẹ thường chiếm ưu thế khi gene liên kết."],

    [147, "di_truyen", "HSG", "Morgan và liên kết gene", "morgan_linkage",
      "Với ba gene liên kết, để lập bản đồ gene đáng tin cậy hơn cần",
      ["phân tích các lớp đời con của phép lai thích hợp và xác định cả trao đổi chéo đơn, kép.", "chỉ đo tần số của một cặp gene bất kì.", "bỏ các nhóm kiểu hình hiếm.", "giả sử mọi gene phân li độc lập."],
      0, "Phân tích lai ba điểm giúp xác định trật tự gene và khoảng cách."],

    [148, "di_truyen", "Vận dụng", "Di truyền giới tính", "sex_inheritance",
      "Ở người, cơ chế xác định giới tính phổ biến là",
      ["XX ở nữ và XY ở nam.", "XY ở nữ và XX ở nam.", "ZZ ở nữ và ZW ở nam.", "mọi cá thể đều XO."],
      0, "Hệ XX/XY phổ biến ở người."],

    [149, "di_truyen", "HSG", "Di truyền giới tính", "sex_inheritance",
      "Tỉ lệ giới tính lí thuyết gần 1:1 ở người chủ yếu do",
      ["trứng đều mang X, tinh trùng mang X hoặc Y với xác suất gần bằng nhau.", "trứng mang X hoặc Y với xác suất bằng nhau.", "tinh trùng chỉ mang X.", "NST giới tính không phân li."],
      0, "Hai loại tinh trùng X và Y được tạo ra với tỉ lệ xấp xỉ ngang nhau."],

    [150, "di_truyen", "HSG", "Di truyền giới tính", "sex_inheritance",
      "Một gene lặn nằm trên X, không có allele tương ứng trên Y. Nam giới biểu hiện tính trạng lặn khi",
      ["mang allele lặn trên X.", "mang hai allele lặn trên X và Y.", "mang allele trội trên X.", "không có NST giới tính."],
      0, "Nam chỉ có một X nên allele lặn có thể biểu hiện."],

    [151, "di_truyen", "HSG tỉnh", "Di truyền giới tính", "sex_inheritance",
      "Người mẹ dị hợp mang allele lặn liên kết X, người cha bình thường. Xác suất một người con trai biểu hiện tính trạng lặn là",
      ["0.", "1/4.", "1/2.", "1."],
      2, "Con trai nhận X từ mẹ; xác suất nhận X mang allele lặn là 1/2."],

    [152, "di_truyen", "HSG", "Đột biến NST", "chromosome_mut",
      "Một tác nhân làm đứt gãy NST rồi các đầu nối lại sai vị trí có thể gây",
      ["đột biến cấu trúc NST như mất đoạn, lặp đoạn, đảo đoạn hoặc chuyển đoạn.", "chỉ đột biến đồng nghĩa.", "chỉ thay thế một nucleotide.", "tăng phiên mã mọi gene."],
      0, "Đứt gãy và nối sai là cơ chế phát sinh đột biến cấu trúc NST."],

    [153, "di_truyen", "HSG tỉnh", "Đột biến NST", "chromosome_mut",
      "Một thể 2n-1 hình thành phổ biến do",
      ["một cặp NST không phân li trong giảm phân tạo giao tử thiếu một NST, kết hợp với giao tử bình thường.", "một gene bị thay thế nucleotide.", "một đoạn DNA được phiên mã.", "một tế bào nguyên phân bình thường."],
      0, "Giao tử n-1 kết hợp giao tử n tạo hợp tử 2n-1."],

    [154, "di_truyen", "Vận dụng", "Gene ngoài nhân", "extranuclear",
      "Di truyền gene ngoài nhân liên quan đến gene nằm trong",
      ["ti thể hoặc lạp thể.", "ribosome tự do.", "màng sinh chất.", "dịch bào."],
      0, "Gene ngoài nhân ở các bào quan như ti thể và lạp thể."],

    [155, "di_truyen", "HSG", "Gene ngoài nhân", "extranuclear",
      "Một đặc điểm thường gặp của di truyền gene ngoài nhân ở thực vật là",
      ["kiểu hình đời con có thể phụ thuộc nguồn tế bào chất của giao tử mẹ.", "luôn tuân theo tỉ lệ 3:1.", "gene chỉ truyền qua giao tử đực.", "gene nằm trên NST Y."],
      0, "Tế bào chất của hợp tử chủ yếu có nguồn gốc từ giao tử cái ở nhiều loài."],

    [156, "di_truyen", "HSG tỉnh", "Gene ngoài nhân", "extranuclear",
      "Trong thí nghiệm lai thuận nghịch, nếu kết quả hai phép lai khác nhau rõ rệt, một giả thuyết cần kiểm tra là",
      ["di truyền liên kết giới tính hoặc di truyền ngoài nhân, ngoài ảnh hưởng của môi trường mẹ.", "mọi gene đều phân li độc lập.", "không có gene nào tham gia tính trạng.", "mã di truyền thay đổi giữa hai phép lai."],
      0, "Lai thuận nghịch khác nhau có thể gợi ý di truyền theo giới tính hoặc tế bào chất."],

    [157, "di_truyen", "Vận dụng", "Di truyền quần thể", "population_genetics",
      "Tần số allele A trong quần thể được tính bằng",
      ["tỉ lệ số bản sao allele A trên tổng số bản sao allele tại locus.", "tỉ lệ cá thể có kiểu hình trội.", "tỉ lệ số cá thể dị hợp.", "số lượng cá thể AA chia tổng số cá thể."],
      0, "Tần số allele tính trên tổng số bản sao allele ở quần thể."],

    [158, "di_truyen", "HSG", "Di truyền quần thể", "population_genetics",
      "Một quần thể có cấu trúc 0,36AA : 0,48Aa : 0,16aa. Tần số allele A là",
      ["0,36.", "0,48.", "0,60.", "0,84."],
      2, "p=f(AA)+1/2f(Aa)=0,36+0,24=0,60."],

    [159, "di_truyen", "HSG tỉnh", "Di truyền quần thể", "population_genetics",
      "Quần thể cân bằng Hardy–Weinberg có tần số kiểu gene aa = 0,09. Tần số allele a là",
      ["0,03.", "0,09.", "0,30.", "0,70."],
      2, "q²=0,09 nên q=0,30."],

    [160, "di_truyen", "HSG", "Di truyền quần thể", "population_genetics",
      "Quần thể cân bằng có p=0,7 và q=0,3. Tần số kiểu gene dị hợp là",
      ["0,09.", "0,21.", "0,42.", "0,49."],
      2, "2pq=2×0,7×0,3=0,42."],

    [161, "di_truyen", "HSG tỉnh", "Di truyền quần thể", "population_genetics",
      "Ở quần thể Hardy–Weinberg, bệnh lặn có tần số 1/10.000. Tần số người dị hợp mang allele bệnh xấp xỉ",
      ["0,0001.", "0,0099.", "0,0198.", "0,9801."],
      2, "q=0,01; p=0,99; 2pq=0,0198."],

    [162, "di_truyen", "HSG", "Di truyền quần thể", "population_genetics",
      "Một quần thể tự thụ phấn liên tiếp qua các thế hệ, nếu không có các nhân tố tiến hóa khác, xu hướng là",
      ["tỉ lệ dị hợp giảm, tỉ lệ đồng hợp tăng; tần số allele không đổi.", "tỉ lệ dị hợp tăng, tần số allele đổi liên tục.", "tần số allele trội tăng bắt buộc.", "quần thể luôn đạt cân bằng Hardy–Weinberg sau một thế hệ."],
      0, "Tự thụ phấn làm tăng đồng hợp và giảm dị hợp nhưng không tự làm đổi tần số allele."],

    [163, "di_truyen", "HSG", "Di truyền quần thể", "population_genetics",
      "Một quần thể đang cân bằng Hardy–Weinberg. Nếu có chọn lọc chống lại kiểu gene aa, thay đổi có khả năng xuất hiện là",
      ["tần số allele a giảm qua thế hệ nếu chọn lọc làm giảm đóng góp sinh sản của aa.", "tần số allele a luôn giữ nguyên.", "tần số allele A bằng 0.", "tất cả cá thể trở thành dị hợp."],
      0, "Chọn lọc tự nhiên có thể làm thay đổi tần số allele."],

    [164, "di_truyen", "HSG tỉnh", "Di truyền quần thể", "population_genetics",
      "Điều kiện nào sau đây không phù hợp với mô hình Hardy–Weinberg lí tưởng?",
      ["Có đột biến xảy ra làm thay đổi allele.", "Quần thể kích thước rất lớn.", "Giao phối ngẫu nhiên.", "Không có di nhập gene."],
      0, "Đột biến là nhân tố làm thay đổi tần số allele, vi phạm điều kiện cân bằng."],

    [165, "di_truyen", "HSG", "Di truyền quần thể", "population_genetics",
      "Một quần thể có tần số allele A = 0,4; a = 0,6. Nếu ngẫu phối và đạt cân bằng, tần số kiểu gene AA, Aa, aa lần lượt là",
      ["0,16; 0,48; 0,36.", "0,4; 0,6; 0.", "0,36; 0,48; 0,16.", "0,25; 0,5; 0,25."],
      0, "p²=0,16; 2pq=0,48; q²=0,36."],

    [166, "di_truyen", "HSG tỉnh", "Di truyền quần thể", "population_genetics",
      "Một quần thể có 1000 cá thể, trong đó 160 aa và đang cân bằng Hardy–Weinberg. Số cá thể dị hợp dự kiến là",
      ["320.", "480.", "640.", "840."],
      1, "q²=0,16 nên q=0,4, p=0,6; 2pq=0,48; 480 cá thể."],

    [167, "di_truyen", "HSG", "Di truyền quần thể", "population_genetics",
      "Một quần thể ban đầu có 40% AA, 40% Aa, 20% aa. Sau một thế hệ tự thụ phấn hoàn toàn, tần số Aa dự kiến là",
      ["10%.", "20%.", "30%.", "40%."],
      1, "Dị hợp giảm một nửa qua mỗi thế hệ tự thụ: 40%×1/2=20%."],

    [168, "di_truyen", "Vận dụng", "Kiểu gene – môi trường", "gene_env_breeding",
      "Mức phản ứng là",
      ["tập hợp các kiểu hình mà một kiểu gene có thể biểu hiện trong những môi trường khác nhau.", "tập hợp allele của một quần thể.", "tỉ lệ giao tử được tạo ra.", "tổng số gene trên một NST."],
      0, "Mức phản ứng mô tả giới hạn biến đổi kiểu hình của một kiểu gene."],

    [169, "di_truyen", "HSG", "Kiểu gene – môi trường", "gene_env_breeding",
      "Hai cây cùng kiểu gene được trồng trong điều kiện dinh dưỡng khác nhau và có chiều cao khác nhau. Hiện tượng này minh họa",
      ["ảnh hưởng của môi trường lên sự biểu hiện kiểu hình trong mức phản ứng.", "đột biến gene bắt buộc.", "phân li độc lập.", "di truyền ngoài nhân."],
      0, "Môi trường tác động lên kiểu hình mà không nhất thiết đổi kiểu gene."],

    [170, "di_truyen", "HSG tỉnh", "Kiểu gene – môi trường", "gene_env_breeding",
      "Một tính trạng có mức di truyền cao nhưng vẫn chịu ảnh hưởng môi trường. Kết luận đúng nhất là",
      ["kiểu hình là kết quả tương tác giữa kiểu gene và môi trường; mức di truyền không đồng nghĩa môi trường không ảnh hưởng.", "môi trường không bao giờ tác động.", "mọi cá thể cùng kiểu gene có kiểu hình luôn giống tuyệt đối.", "kiểu gene không có vai trò."],
      0, "Di truyền và môi trường cùng đóng góp vào kiểu hình."],

    [171, "di_truyen", "Vận dụng", "Di truyền học người", "human_genetics",
      "Phương pháp phả hệ hữu ích nhất để",
      ["theo dõi sự di truyền tính trạng qua các thế hệ trong gia đình.", "đếm số nucleotide của DNA bằng mắt.", "đo trực tiếp tốc độ quang hợp.", "xác định cường độ hô hấp của hạt."],
      0, "Phả hệ giúp suy luận kiểu di truyền từ quan hệ huyết thống và biểu hiện tính trạng."],

    [172, "di_truyen", "HSG", "Di truyền học người", "human_genetics",
      "Một tính trạng xuất hiện ở nam nhiều hơn nữ, truyền từ mẹ mang allele đến con trai và không truyền trực tiếp từ cha sang con trai. Kiểu di truyền cần ưu tiên kiểm tra là",
      ["lặn liên kết X.", "liên kết Y.", "ngoài nhân chỉ từ cha.", "trội trên NST thường với xác suất tuyệt đối."],
      0, "Mẫu hình gợi ý gene lặn liên kết X, cần kiểm tra thêm phả hệ."],

    [173, "di_truyen", "HSG tỉnh", "Di truyền học người", "human_genetics",
      "Trong phả hệ, bố mẹ đều không biểu hiện bệnh nhưng sinh con gái mắc bệnh. Giả sử tính trạng đơn gene, khả năng phù hợp là",
      ["gene lặn trên NST thường, bố mẹ đều dị hợp mang allele bệnh.", "gene trội trên Y.", "gene trội liên kết X từ bố bình thường.", "di truyền ngoài nhân chỉ từ cha."],
      0, "Bố mẹ dị hợp có thể sinh con đồng hợp lặn; con gái không loại trừ kiểu di truyền này."],

    [174, "di_truyen", "HSG", "Di truyền học người", "human_genetics",
      "Y học tư vấn trước hôn nhân có ý nghĩa chủ yếu là",
      ["đánh giá nguy cơ di truyền và cung cấp thông tin để lựa chọn phù hợp, tự nguyện.", "đảm bảo chắc chắn mọi con sinh ra không mắc bệnh.", "thay thế mọi xét nghiệm y tế.", "làm thay đổi allele của bố mẹ."],
      0, "Tư vấn giúp nhận diện nguy cơ và hỗ trợ quyết định, không bảo đảm tuyệt đối."],

    [175, "di_truyen", "HSG", "Sinh học phân tử", "gene_tech_molbio",
      "Trong tách chiết DNA từ mô thực vật, chất tẩy rửa thường giúp",
      ["phá vỡ màng lipid của tế bào và nhân để giải phóng DNA.", "dịch mã DNA thành protein.", "nhân đôi DNA ngoài tế bào.", "cắt bỏ mọi nucleotide."],
      0, "Chất tẩy giúp phá màng tế bào và màng nhân."],

    [176, "di_truyen", "HSG tỉnh", "Sinh học phân tử", "gene_tech_molbio",
      "Trong quy trình chuyển gene vào thực vật, sau khi đưa DNA tái tổ hợp vào tế bào, bước tiếp theo quan trọng là",
      ["chọn lọc và tái sinh cây mang gene, sau đó kiểm tra sự hiện diện/biểu hiện gene.", "bỏ qua kiểm tra vì mọi tế bào đều nhận gene.", "làm mất toàn bộ hệ gene của cây.", "chỉ đo màu dung dịch nuôi cấy."],
      0, "Cần chọn lọc, tái sinh và xác nhận biến nạp thành công."],

    [190, "di_truyen", "HSG tỉnh", "DNA và gene", "mol_dna_rna_trans",
      "Một DNA mạch kép có 1000 cặp nucleotide, trong đó 350 cặp G-C. Số nucleotide A của phân tử là",
      ["650.", "350.", "1300.", "2000."],
      0, "Còn 650 cặp A-T, nên số A bằng 650."],

    [191, "di_truyen", "HSG", "DNA và gene", "mol_dna_rna_trans",
      "Một phân tử DNA có 1500 cặp nucleotide nhân đôi 3 lần. Tổng số nucleotide tự do môi trường cung cấp là",
      ["9000.", "15000.", "18000.", "21000."],
      3, "Môi trường cung cấp 2×1500×(1+2+4)=21000 nucleotide."],

    [192, "di_truyen", "HSG", "RNA và phiên mã", "mol_dna_rna_trans",
      "Trong dịch mã, anticodon của tRNA có chức năng",
      ["bắt cặp bổ sung với codon trên mRNA.", "mở xoắn DNA.", "gắn promoter.", "cắt intron khỏi DNA."],
      0, "Anticodon nhận diện codon tương ứng trên mRNA."],

    [193, "di_truyen", "HSG tỉnh", "Điều hòa gene", "gene_regulation",
      "Nếu protein điều hòa dạng hoạt hóa bị mất chức năng gắn vào enhancer, ảnh hưởng trực tiếp có khả năng là",
      ["mức phiên mã gene đích giảm.", "gene đích tự nhân đôi nhanh hơn.", "mRNA biến thành DNA.", "ribosome không tạo liên kết peptide ở mọi gene."],
      0, "Enhancer và protein hoạt hóa hỗ trợ tăng phiên mã gene đích."],

    [194, "di_truyen", "HSG tỉnh", "Đột biến gene", "gene_mutation",
      "Một đột biến ở intron có thể ảnh hưởng biểu hiện gene nếu",
      ["làm thay đổi vị trí cắt nối hoặc điều hòa xử lí RNA.", "intron luôn mã hóa toàn bộ protein.", "mọi intron đều không có chức năng.", "DNA bị chuyển thành lipid."],
      0, "Đột biến intron có thể ảnh hưởng splicing và biểu hiện gene."],

    [195, "di_truyen", "HSG", "Mendel và xác suất", "mendel_prob",
      "Trong phép lai Aa × Aa, biết một cá thể con có kiểu hình lặn. Xác suất kiểu gene của cá thể đó là",
      ["Aa.", "AA.", "aa.", "1/2 Aa và 1/2 aa."],
      2, "Với trội hoàn toàn, kiểu hình lặn tương ứng aa."],

    [196, "di_truyen", "HSG tỉnh", "Morgan và liên kết gene", "morgan_linkage",
      "Một cá thể dị hợp hai gene ở trạng thái trans Ab/aB, tần số hoán vị 20%. Tỉ lệ giao tử bố mẹ là",
      ["Ab=40%, aB=40%.", "AB=10%, ab=10%.", "Ab=10%, aB=10%.", "bốn loại đều 25%."],
      0, "Ở trạng thái trans, Ab và aB là giao tử bố mẹ; tổng 80%, mỗi loại 40%."],

    [197, "di_truyen", "HSG", "Di truyền giới tính", "sex_inheritance",
      "Một người cha mắc bệnh do gene lặn trên X, mẹ bình thường không mang allele bệnh. Dự đoán xác suất con gái mắc bệnh theo mô hình gene này.",
      ["0.", "1/4.", "1/2.", "1."],
      0, "Con gái nhận X bệnh từ cha nhưng nhận X bình thường từ mẹ nên dị hợp mang allele, không mắc bệnh lặn."],

    [198, "di_truyen", "HSG tỉnh", "Di truyền quần thể", "population_genetics",
      "Nếu tần số allele a trong quần thể cân bằng là 0,4 thì tần số kiểu gene dị hợp là",
      ["0,16.", "0,24.", "0,48.", "0,64."],
      2, "2pq=2×0,6×0,4=0,48."],

    [199, "di_truyen", "HSG", "Di truyền quần thể", "population_genetics",
      "Một quần thể có kiểu gene quan sát AA=0,25; Aa=0,50; aa=0,25. Tần số allele A và a lần lượt là",
      ["0,25 và 0,75.", "0,50 và 0,50.", "0,75 và 0,25.", "1 và 0."],
      1, "p=0,25+0,5×0,5=0,5; q=0,5."],

    [200, "di_truyen", "HSG tỉnh", "Di truyền học người", "human_genetics",
      "Một bệnh lặn có q=0,1 ở quần thể cân bằng. Tỉ lệ người không mắc bệnh nhưng mang allele bệnh là",
      ["0,01.", "0,09.", "0,18.", "0,81."],
      2, "2pq=2×0,9×0,1=0,18."]
  ];

  window.QUESTION_BANK_MCQ = packMcq(RAW_MCQ);
})();
