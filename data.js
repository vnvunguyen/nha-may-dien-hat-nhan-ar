/* Nội dung bài học. parts: id → [tên, vai trò, mô hình chi tiết (nếu có)] */
window.DATA = {
  common: {},
  models: {
    plant: {
      name: 'Toàn nhà máy', title: 'Nhà máy điện hạt nhân lò nước áp lực (PWR)',
      intro: 'Năng lượng phân hạch làm nóng nước, nước sinh hơi, hơi quay tua bin, tua bin kéo máy phát điện. Mô hình vẽ một vòng tuần hoàn; lò thật có 2 đến 4 vòng như vậy.',
      parts: {
        containment: ['Nhà lò (vỏ bọc bê tông)', 'Bê tông cốt thép dày khoảng 1 m, có lớp lót thép kín. Giữ chất phóng xạ bên trong khi có sự cố và chắn các va đập từ ngoài.'],
        vessel: ['Thùng lò phản ứng', 'Thùng thép dày khoảng 20 cm chứa vùng hoạt. Nước bên trong ở khoảng 155 atm nên nóng trên 300 °C mà vẫn không sôi.', 'reactor'],
        fuel: ['Vùng hoạt (nhiên liệu)', 'Các bó thanh nhiên liệu chứa UO₂ làm giàu 3–5% U-235. Phản ứng phân hạch dây chuyền xảy ra ở đây và tỏa nhiệt.', 'fuel'],
        rods: ['Thanh điều khiển', 'Chứa chất hấp thụ nơtron mạnh như bo, cađimi hoặc hợp kim bạc–inđi–cađimi. Hạ xuống để giảm công suất, thả hết để dừng lò.', 'reactor'],
        pressurizer: ['Bình điều áp', 'Bên trên là hơi, bên dưới là nước. Sấy điện để tăng áp, phun nước lạnh để giảm áp, nhờ đó nước vòng sơ cấp không sôi.'],
        sg: ['Bình sinh hơi', 'Nước nóng của vòng sơ cấp chảy trong hàng nghìn ống nhỏ, truyền nhiệt qua thành ống cho nước vòng thứ cấp hóa hơi. Hai dòng nước không trộn vào nhau.', 'sg'],
        rcp: ['Bơm tuần hoàn sơ cấp', 'Đẩy nước đã nguội bớt từ bình sinh hơi trở lại lò, mỗi giây vài tấn nước.'],
        primary: ['Đường ống vòng sơ cấp', 'Vòng kín nối lò, bình sinh hơi và bơm. Nhánh đỏ khoảng 325 °C, nhánh xanh khoảng 290 °C. Nước vòng này có phóng xạ và luôn ở trong nhà lò.'],
        eccs: ['Bình nước làm mát khẩn cấp', 'Chứa nước pha axit boric nén bằng khí nitơ. Khi áp suất vòng sơ cấp tụt, nước tự chảy vào lò mà không cần điện.'],
        pool: ['Bể nhiên liệu đã sử dụng', 'Bó nhiên liệu lấy ra vẫn phóng xạ và tỏa nhiệt, được ngâm dưới nhiều mét nước vài năm để làm nguội và che chắn bức xạ.'],
        steam: ['Đường ống vòng thứ cấp', 'Nhánh vàng dẫn hơi tới tua bin, nhánh xanh ngọc đưa nước ngưng về bình sinh hơi. Nước vòng này không đi qua lò.'],
        hall: ['Gian tua bin', 'Nhà che tua bin, máy phát điện và bình ngưng. Trong lò nước áp lực, khu vực này bình thường không có nước phóng xạ.'],
        turbine: ['Tua bin hơi', 'Hơi giãn nở đẩy các tầng cánh làm trục quay. Gồm phần cao áp và phần hạ áp nối trên cùng một trục.', 'turbine'],
        generator: ['Máy phát điện', 'Rôto nam châm điện quay cùng trục tua bin. Từ thông biến thiên qua cuộn dây stato tạo ra điện xoay chiều 3 pha.', 'turbine'],
        condenser: ['Bình ngưng', 'Hơi ra khỏi tua bin gặp các ống nước lạnh, ngưng lại thành nước. Áp suất trong bình rất thấp nên hơi giãn nở được nhiều hơn.', 'turbine'],
        feedpump: ['Bơm nước cấp', 'Nâng áp suất nước ngưng rồi đưa về bình sinh hơi.'],
        cooling: ['Đường ống vòng làm mát', 'Mang nhiệt thải từ bình ngưng tới tháp làm mát. Nhà máy ven biển có thể dùng thẳng nước biển và không cần tháp.'],
        cwpump: ['Bơm nước làm mát', 'Đưa nước đã nguội từ bể dưới chân tháp trở lại bình ngưng.'],
        tower: ['Tháp làm mát', 'Nước ấm được phun thành giọt, không khí hút từ dưới lên làm nguội nước. Đám mây trên đỉnh tháp là hơi nước ngưng tụ, không phải khói hay chất phóng xạ.'],
        transformer: ['Máy biến áp tăng áp', 'Tăng điện áp từ khoảng 20 kV lên tới 500 kV để giảm hao phí khi truyền tải.'],
        grid: ['Đường dây truyền tải', 'Đưa điện năng lên lưới điện quốc gia.']
      },
      steps: [['fuel', 'Hạt nhân U-235 phân hạch, năng lượng hạt nhân chuyển thành nhiệt.'], ['primary', 'Nước vòng sơ cấp nhận nhiệt, nóng khoảng 325 °C nhưng không sôi vì áp suất cao.'], ['sg', 'Nhiệt truyền qua thành ống, nước vòng thứ cấp hóa hơi.'], ['turbine', 'Hơi nước làm quay tua bin: nhiệt năng thành cơ năng.'], ['generator', 'Máy phát điện biến cơ năng thành điện năng.'], ['condenser', 'Hơi ngưng thành nước và được bơm trở lại bình sinh hơi.'], ['tower', 'Nhiệt thải ra khí quyển qua tháp làm mát. Khoảng hai phần ba nhiệt của lò không thành điện.'], ['transformer', 'Máy biến áp tăng áp rồi đưa điện lên lưới.']]
    },
    reactor: {
      name: 'Lò phản ứng', title: 'Bên trong thùng lò phản ứng',
      intro: 'Nước lạnh vào từ cổ ống, đi xuống theo khe sát thành thùng, vòng lên qua vùng hoạt rồi mang nhiệt ra ngoài.',
      parts: {
        vessel: ['Thân thùng lò', 'Thép hợp kim dày khoảng 20 cm, mặt trong phủ thép không gỉ. Cao chừng 12 m, đường kính trong chừng 4 m.'],
        head: ['Nắp thùng lò', 'Ghép với thân bằng hàng bu lông lớn. Được mở ra khi thay nhiên liệu, thường 12 đến 18 tháng một lần.'],
        drive: ['Cơ cấu truyền động thanh điều khiển', 'Nâng, hạ thanh bằng nam châm điện. Mất điện thì nam châm nhả, thanh rơi vào vùng hoạt do trọng lực và lò dừng.'],
        rods: ['Thanh điều khiển', 'Hấp thụ nơtron. Cắm sâu thì k < 1 và công suất giảm; rút ra thì k > 1 và công suất tăng; giữ ổn định thì k = 1.'],
        barrel: ['Giỏ vùng hoạt', 'Ống thép ngăn dòng nước lạnh đi xuống ở phía ngoài với dòng nước nóng đi lên ở phía trong.'],
        fuel: ['Các bó nhiên liệu', 'Lò cỡ 1000 MW có khoảng 150 đến 200 bó. Hãy mở mô hình Nhiên liệu để xem bên trong một bó.', 'fuel'],
        plate: ['Tấm đỡ vùng hoạt', 'Đỡ các bó nhiên liệu. Nhiều lỗ khoan chia đều dòng nước đi lên.'],
        water: ['Nước: chất làm chậm và tải nhiệt', 'Nước vừa mang nhiệt đi, vừa làm chậm nơtron nhanh thành nơtron nhiệt để U-235 dễ bắt. Nước nóng lên thì loãng đi, phản ứng tự yếu bớt.'],
        inlet: ['Cổ ống nước vào', 'Nước khoảng 290 °C từ bơm sơ cấp đi vào.'],
        outlet: ['Cổ ống nước ra', 'Nước khoảng 325 °C đi sang bình sinh hơi.']
      },
      steps: [['inlet', 'Nước khoảng 290 °C đi vào thùng lò.'], ['barrel', 'Nước đi xuống trong khe giữa thành thùng và giỏ vùng hoạt.'], ['plate', 'Nước đổi chiều, chui qua các lỗ của tấm đỡ.'], ['fuel', 'Nước chảy dọc các thanh nhiên liệu, nhận nhiệt.'], ['rods', 'Thanh điều khiển giữ cho k = 1 để công suất không đổi.'], ['outlet', 'Nước khoảng 325 °C ra khỏi lò.']]
    },
    sg: {
      name: 'Bình sinh hơi', title: 'Bình sinh hơi ống chữ U',
      intro: 'Nơi hai vòng nước gặp nhau mà không trộn lẫn: nhiệt đi qua thành ống, nước phóng xạ thì không.',
      parts: {
        shell: ['Vỏ bình', 'Thùng thép cao khoảng 20 m. Bên trong là nước và hơi của vòng thứ cấp ở khoảng 60 đến 70 atm.'],
        tubes: ['Chùm ống chữ U', 'Vài nghìn ống mỏng cho tổng diện tích trao đổi nhiệt hàng nghìn mét vuông. Nước sơ cấp đi lên một nhánh, xuống nhánh kia và nguội dần.'],
        sheet: ['Mặt sàng', 'Tấm thép dày giữ đầu các ống, ngăn nước sơ cấp với nước thứ cấp.'],
        channel: ['Khoang nước sơ cấp', 'Vách ngăn ở giữa chia khoang thành hai nửa: nước nóng vào và nước nguội ra.'],
        hot: ['Ống nước nóng vào', 'Nước sơ cấp khoảng 325 °C từ lò tới.'],
        cold: ['Ống nước nguội ra', 'Nước sơ cấp khoảng 290 °C về bơm rồi về lò.'],
        support: ['Tấm đỡ ống', 'Giữ khoảng cách giữa các ống và chống rung.'],
        feed: ['Vòng cấp nước', 'Phân phối nước thứ cấp vào bình, nước chảy xuống sát vỏ rồi đi lên giữa các ống.'],
        separator: ['Bộ tách ẩm', 'Tạo xoáy để giọt nước văng ra, chỉ cho hơi khô đi tới tua bin. Giọt nước có thể làm mòn cánh tua bin.'],
        steam: ['Ống hơi ra', 'Hơi bão hòa khoảng 280 °C đi tới tua bin.']
      },
      steps: [['hot', 'Nước sơ cấp nóng vào nửa khoang đáy.'], ['tubes', 'Nước chạy trong ống chữ U và truyền nhiệt qua thành ống.'], ['cold', 'Nước sơ cấp đã nguội bớt quay về lò.'], ['feed', 'Nước thứ cấp vào ở phía ngoài ống và sôi.'], ['separator', 'Hỗn hợp hơi và nước được tách ẩm.'], ['steam', 'Hơi khô đi tới tua bin.']]
    },
    turbine: {
      name: 'Tua bin – máy phát', title: 'Tua bin, máy phát điện và bình ngưng',
      intro: 'Các rôto nối trên một trục. Hơi càng giãn nở thì thể tích càng lớn nên cánh tua bin hạ áp dài hơn nhiều.',
      parts: {
        hpcase: ['Vỏ tua bin cao áp', 'Chịu áp suất và nhiệt độ của hơi mới vào.'],
        hp: ['Rôto cao áp', 'Hơi áp suất cao đẩy các tầng cánh ngắn.'],
        lpcase: ['Vỏ tua bin hạ áp', 'Hơi vào ở giữa và tỏa về hai đầu nên lực đẩy dọc trục cân bằng nhau.'],
        lp: ['Rôto hạ áp', 'Cánh dài dần về hai đầu, tầng cuối có thể dài hơn 1 m.'],
        shaft: ['Trục chung', 'Truyền cơ năng từ tua bin sang máy phát điện.'],
        stator: ['Stato máy phát', 'Lõi thép ghép từ các lá mỏng, trong rãnh có ba cuộn dây lệch nhau 120°.'],
        coils: ['Cuộn dây stato', 'Từ thông biến thiên qua cuộn dây sinh ra suất điện động cảm ứng.'],
        rotor: ['Rôto máy phát', 'Nam châm điện quay. Rôto 2 cực quay 3000 vòng/phút, 4 cực quay 1500 vòng/phút để có tần số 50 Hz.'],
        exciter: ['Bộ kích từ', 'Cấp dòng điện một chiều cho nam châm điện của rôto.'],
        condcase: ['Vỏ bình ngưng', 'Giữ áp suất rất thấp, chỉ khoảng 0,05 atm.'],
        condtubes: ['Ống nước làm mát', 'Nước lạnh chảy trong ống, hơi ngưng thành giọt ở mặt ngoài ống.'],
        pipes: ['Đường dẫn hơi', 'Đưa hơi vào phần cao áp rồi sang phần hạ áp.']
      },
      steps: [['pipes', 'Hơi từ bình sinh hơi vào phần cao áp.'], ['hp', 'Hơi đẩy cánh cao áp, áp suất giảm dần.'], ['lp', 'Hơi vào giữa phần hạ áp, tỏa ra hai đầu.'], ['condtubes', 'Hơi ngưng thành nước trên các ống lạnh.'], ['shaft', 'Trục kéo rôto máy phát quay.'], ['coils', 'Điện xoay chiều 3 pha xuất hiện trong cuộn dây stato.']]
    },
    fuel: {
      name: 'Nhiên liệu', title: 'Bó nhiên liệu và thanh nhiên liệu',
      intro: 'Bên trái là bó 17 × 17 vị trí. Bên phải là một thanh nhiên liệu phóng to, vẽ ngắn lại để thấy bên trong.',
      parts: {
        topn: ['Đầu trên của bó', 'Chỗ để máy thay nhiên liệu móc vào. Thanh điều khiển đi qua đây để xuống ống dẫn.'],
        frods: ['Các thanh nhiên liệu', '264 thanh trong một bó, mỗi thanh dài khoảng 4 m, đường kính gần 1 cm.'],
        guide: ['Ống dẫn thanh điều khiển', '24 ống để thanh điều khiển trượt vào, thêm 1 ống ở giữa để đặt cảm biến.'],
        grid: ['Lưới định vị', 'Giữ khoảng cách giữa các thanh để nước chảy đều quanh từng thanh.'],
        botn: ['Đầu dưới của bó', 'Tựa lên tấm đỡ vùng hoạt, có lỗ cho nước đi lên.'],
        clad: ['Vỏ thanh nhiên liệu', 'Hợp kim ziriconi dày khoảng 0,6 mm: ít hấp thụ nơtron, chịu nhiệt, giữ sản phẩm phân hạch. Khe hẹp bên trong chứa khí heli.'],
        pellet: ['Viên nhiên liệu UO₂', 'Viên gốm cao khoảng 1 cm, nóng chảy ở khoảng 2800 °C. Một viên nặng khoảng 7 g tỏa nhiệt cỡ gần 1 tấn than.'],
        spring: ['Lò xo', 'Ép các viên sát nhau và chừa khoang trống cho khí sinh ra khi phân hạch.'],
        plug: ['Nút hàn kín', 'Bịt hai đầu thanh, không cho chất phóng xạ thoát ra nước.']
      },
      steps: [['pellet', 'Phân hạch xảy ra trong viên UO₂.'], ['clad', 'Nhiệt truyền qua khe heli và vỏ ziriconi.'], ['frods', 'Nước chảy giữa các thanh mang nhiệt đi.'], ['guide', 'Thanh điều khiển trượt trong ống dẫn để chỉnh phản ứng.']]
    },
    fission: {
      name: 'Phân hạch', title: 'Một phản ứng phân hạch U-235',
      intro: 'Một cách phân hạch thường gặp, vẽ đúng số prôtôn (đỏ) và nơtron (xám): ¹n + ²³⁵U → ¹⁴¹Ba + ⁹²Kr + 3 ¹n, tỏa khoảng 200 MeV.',
      parts: {
        n0: ['Nơtron nhiệt', 'Nơtron chậm có động năng chỉ khoảng 0,025 eV. U-235 bắt nơtron chậm dễ hơn nhiều so với nơtron nhanh.'],
        ba: ['Mảnh Ba-141', '56 prôtôn và 85 nơtron. Trước khi vỡ, các nuclôn này nằm trong hạt nhân U-235. Mảnh vỡ thường có tính phóng xạ β⁻.'],
        kr: ['Mảnh Kr-92', '36 prôtôn và 56 nơtron. Trước khi vỡ, các nuclôn này nằm trong hạt nhân U-235. Hai mảnh bay ra mang phần lớn năng lượng.'],
        nn: ['Ba nơtron mới', 'Trung bình một phân hạch sinh khoảng 2,4 nơtron. Muốn phản ứng duy trì ổn định thì đúng một nơtron gây ra phân hạch tiếp theo (k = 1).'],
        u2: ['Hạt nhân U-235 khác', '92 prôtôn và 143 nơtron. Bắt được một nơtron thì lại phân hạch, tạo thành phản ứng dây chuyền.', 'chain'],
        boron: ['Thanh điều khiển chứa bo', 'Bo-10 bắt nơtron mà không phân hạch, nhờ đó số nơtron không tăng quá mức.'],
        h2o: ['Phân tử nước', 'Nơtron nhanh va chạm với hạt nhân hiđrô nhẹ, mất dần động năng và trở thành nơtron nhiệt.']
      },
      steps: [['n0', 'Nơtron chậm bay tới hạt nhân U-235.'], ['ba', 'U-236 tạo thành, bị biến dạng rồi vỡ thành Ba-141 và Kr-92.'], ['nn', 'Ba nơtron nhanh bay ra.'], ['u2', 'Một nơtron gặp U-235 khác, phản ứng tiếp diễn.'], ['boron', 'Một nơtron bị thanh điều khiển hấp thụ.'], ['h2o', 'Một nơtron va chạm với nước và bị làm chậm.']]
    },
    chain: {
      name: 'Dây chuyền', title: 'Phản ứng dây chuyền và hệ số k',
      intro: 'Nhiều hạt nhân U-235 đặt trong nước. Hệ số nhân nơtron k là số nơtron trung bình của mỗi phân hạch gây ra được phân hạch tiếp theo. Chọn k để xem phản ứng tắt dần, duy trì hay tăng vọt.',
      parts: {
        u: ['Hạt nhân U-235', 'Đang chờ nơtron. Mỗi cụm chỉ là hình tượng trưng, không vẽ đủ 235 nuclôn.', 'fission'],
        frag: ['Hai mảnh vỡ', 'Hạt nhân vừa phân hạch vỡ thành hai mảnh và tỏa khoảng 200 MeV. Sau vài thế hệ, mô hình thay bằng hạt nhân mới vì nhiên liệu thật có rất nhiều U-235.', 'fission'],
        neut: ['Nơtron sinh ra', 'Mỗi phân hạch sinh 2 hoặc 3 nơtron, trung bình khoảng 2,4. Màu vàng: gây phân hạch tiếp. Màu lục: bị thanh điều khiển hấp thụ. Màu xám: thoát ra ngoài hoặc bị hấp thụ mà không gây phân hạch.'],
        crod: ['Thanh điều khiển', 'Cắm càng sâu thì càng nhiều nơtron bị hấp thụ, k càng nhỏ. Rút lên thì k tăng.', 'reactor'],
        water: ['Nước làm chậm nơtron', 'Nơtron mới sinh rất nhanh. Va chạm với nước làm chúng chậm lại để U-235 dễ bắt hơn.']
      },
      steps: [['neut', 'Nơtron ban đầu bắn vào các hạt nhân U-235.'], ['frag', 'Mỗi hạt nhân vỡ, tỏa năng lượng và sinh 2 hoặc 3 nơtron.'], ['crod', 'Một phần nơtron bị hấp thụ hoặc thoát ra ngoài.'], ['u', 'Trung bình còn k nơtron gây phân hạch ở thế hệ sau.']]
    }
  },
  barriers: [['fuel', 'pellet', 'Viên gốm UO₂', 'Giữ phần lớn sản phẩm phân hạch ngay trong mạng tinh thể.'], ['fuel', 'clad', 'Vỏ thanh nhiên liệu', 'Ống ziriconi hàn kín.'], ['plant', 'vessel', 'Thùng lò và vòng sơ cấp', 'Vòng thép kín, chịu áp suất cao.'], ['plant', 'containment', 'Nhà lò', 'Bê tông cốt thép dày, có lớp lót thép.']],
  quiz: [
    ['Lúc đầu có 100 phân hạch, k = 2. Số phân hạch ở thế hệ thứ ba sau đó là', ['200', '600', '800', '1600'], 2, 'Sau n thế hệ có N = N₀·kⁿ = 100·2³ = 800 phân hạch.'],
    ['Muốn chuyển lò từ k > 1 về k = 1, người ta', ['rút thanh điều khiển lên', 'hạ thanh điều khiển xuống sâu hơn', 'thêm nhiên liệu', 'dừng bơm nước'], 1, 'Thanh điều khiển cắm sâu hơn hấp thụ thêm nơtron nên k giảm.'],
    ['Phần nào của nhà máy điện hạt nhân thay cho lò đốt than của nhà máy nhiệt điện?', ['Tua bin', 'Lò phản ứng', 'Bình ngưng', 'Tháp làm mát'], 1, 'Lò phản ứng là nguồn nhiệt. Phần tua bin, máy phát điện của hai loại nhà máy giống nhau.'],
    ['Nước vòng sơ cấp nóng trên 300 °C mà không sôi vì', ['nước có pha muối', 'nước chảy rất nhanh', 'áp suất rất cao', 'nước không tiếp xúc với không khí'], 2, 'Áp suất khoảng 155 atm làm nhiệt độ sôi tăng lên khoảng 345 °C.'],
    ['Thanh điều khiển có tác dụng', ['hấp thụ nơtron', 'làm chậm nơtron', 'tạo thêm nơtron', 'truyền nhiệt cho nước'], 0, 'Bo, cađimi bắt nơtron nên làm giảm số phân hạch. Việc làm chậm nơtron là của nước.'],
    ['Lò hoạt động với công suất không đổi khi hệ số nhân nơtron', ['k = 0', 'k < 1', 'k = 1', 'k > 1'], 2, 'Trung bình mỗi phân hạch gây ra đúng một phân hạch tiếp theo.'],
    ['Đám mây trắng trên đỉnh tháp làm mát là', ['khói từ lò phản ứng', 'khí phóng xạ', 'khí CO₂', 'hơi nước ngưng tụ thành giọt nhỏ'], 3, 'Tháp chỉ làm nguội nước của vòng thứ ba, không tiếp xúc với nước trong lò.'],
    ['Trong phản ứng ¹n + ²³⁵U → ¹⁴¹Ba + ⁹²Kr + x ¹n, giá trị của x là', ['1', '2', '3', '4'], 2, 'Bảo toàn số khối: 1 + 235 = 141 + 92 + x, suy ra x = 3.'],
    ['Lò có công suất nhiệt 3000 MW, nhà máy phát 1000 MW điện. Hiệu suất khoảng', ['25%', '33%', '50%', '67%'], 1, 'H = 1000/3000 ≈ 33%. Phần còn lại là nhiệt thải.'],
    ['Sau khi dập lò, vì sao vẫn phải bơm nước làm mát?', ['Các sản phẩm phân hạch còn phóng xạ và tỏa nhiệt', 'Phản ứng dây chuyền không dừng được', 'Tua bin còn nóng', 'Để rửa thanh nhiên liệu'], 0, 'Nhiệt dư ban đầu khoảng 6 đến 7% công suất và giảm dần theo thời gian.']
  ]
};
