module.exports = {
  category: 'Computer Science',
  title: 'Thuật toán trực quan: sắp xếp và đường đi ngắn nhất',
  thumbnail: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=80',
  level: 'INTERMEDIATE',
  price: 0,
  description:
    'Nhìn thuật toán chạy trước, phân tích sau. Khóa học so sánh các thuật toán sắp xếp qua video mô phỏng, rồi đi từ đồ thị, BFS đến Dijkstra với ví dụ tính tay và mã JavaScript chạy được.',
  sections: [
    ['Sắp xếp', [
      ['Xem 15 thuật toán sắp xếp chạy', 7, `Mỗi cột trong video là một số, cột càng cao thì số càng lớn. Âm thanh thay đổi theo giá trị đang được so sánh. Góc trên bên trái hiện tên thuật toán, số lần so sánh và số lần truy cập mảng.

Thứ tự xuất hiện: selection sort, insertion sort, quick sort, merge sort, heap sort, radix sort LSD, radix sort MSD, std::sort (introsort), std::stable_sort, shell sort, bubble sort, cocktail shaker sort, gnome sort, bitonic sort và bogo sort.

Lưu ý khi so sánh: tác giả chỉnh số phần tử và tốc độ riêng cho từng thuật toán để video không quá dài. Vì vậy đừng kết luận thuật toán nào nhanh hơn dựa vào thời gian trên màn hình. Hãy nhìn số lần so sánh và cách các cột di chuyển.

Gợi ý quan sát: selection sort xây dần phần đã đúng vị trí từ bên trái, mỗi lượt quét hết phần còn lại. Merge sort tạo ra các đoạn nhỏ đã sắp xếp rồi trộn thành đoạn lớn hơn. Quick sort chia mảng quanh phần tử chốt nên bạn thấy các khối thấp và cao tách ra. Radix sort không so sánh các phần tử với nhau mà phân nhóm theo từng chữ số.

Bogo sort xáo trộn ngẫu nhiên đến khi tình cờ đúng thứ tự. Nó có mặt để cho vui.

Bài tập: xem lại đoạn insertion sort và bubble sort, rồi mô tả bằng một câu mỗi thuật toán giữ điều gì luôn đúng sau mỗi lượt.

Nguồn video: "15 Sorting Algorithms in 6 Minutes", tác giả Timo Bingmann, giấy phép CC BY 3.0 (https://creativecommons.org/licenses/by/3.0), lấy từ Wikimedia Commons (https://commons.wikimedia.org/wiki/File:15_Sorting_Algorithms_in_6_Minutes.webm). Video đã được chuyển sang định dạng MP4, nội dung giữ nguyên.`, true, { video: 'algo-01-sorting.mp4' }],
      ['Chọn thuật toán sắp xếp', 15, `Trong công việc, bạn hiếm khi tự viết hàm sắp xếp. Điều cần biết là hàm có sẵn bảo đảm gì và khi nào nó không hợp.

Insertion sort: tốt nhất O(n) khi mảng gần như đã đúng thứ tự, xấu nhất O(n^2), không cần thêm bộ nhớ và ổn định. Rất nhanh với mảng vài chục phần tử, nên nhiều thư viện dùng nó cho các đoạn nhỏ.

Merge sort: luôn O(n log n), ổn định, cần thêm bộ nhớ O(n). Hợp với dữ liệu lớn hơn RAM vì có thể trộn từng phần từ đĩa.

Quick sort: trung bình O(n log n), xấu nhất O(n^2) khi phần tử chốt luôn rơi vào đầu hoặc cuối. Chọn chốt ngẫu nhiên khiến trường hợp xấu rất khó xảy ra. Bản thông thường không ổn định.

Heap sort: luôn O(n log n) và chỉ cần O(1) bộ nhớ thêm, nhưng thường chậm hơn quick sort vì truy cập bộ nhớ nhảy xa. Không ổn định.

Radix sort: O(k * n) với k là số chữ số. Chỉ dùng được khi khóa tách được thành chữ số hoặc ký tự.

Ổn định (stable) nghĩa là hai phần tử bằng nhau giữ nguyên thứ tự ban đầu. Ví dụ danh sách đơn hàng đã sắp theo ngày, nay sắp tiếp theo tên khách: thuật toán ổn định giữ các đơn của cùng một khách theo đúng thứ tự ngày.

Trong JavaScript, Array.prototype.sort bắt buộc ổn định từ ES2019. Nhưng nếu không truyền hàm so sánh, nó so sánh theo chuỗi:

\`\`\`js
[10, 9, 1].sort();                 // [1, 10, 9]
[10, 9, 1].sort((a, b) => a - b);  // [1, 9, 10]
\`\`\`

Khi chỉ cần mười phần tử lớn nhất trong một triệu phần tử, đừng sắp xếp cả mảng. Dùng heap kích thước mười cho O(n log 10).`, true],
    ]],
    ['Đồ thị và đường đi ngắn nhất', [
      ['Biểu diễn đồ thị và duyệt BFS', 15, `Đồ thị gồm các đỉnh và các cạnh nối giữa chúng. Bản đồ đường đi, mạng bạn bè hay quan hệ phụ thuộc giữa các gói thư viện đều là đồ thị.

Có hai cách lưu phổ biến. Danh sách kề lưu với mỗi đỉnh danh sách hàng xóm, tốn O(V + E) bộ nhớ, hợp với đồ thị thưa. Ma trận kề lưu bảng V x V, tốn O(V^2) nhưng kiểm tra hai đỉnh có nối nhau chỉ mất O(1), hợp với đồ thị dày.

Duyệt theo chiều rộng (BFS) thăm các đỉnh theo từng lớp tính từ điểm xuất phát, dùng một hàng đợi:

\`\`\`js
function bfs(graph, start) {
  const distance = { [start]: 0 };
  const queue = [start];
  for (const node of queue) {
    for (const next of graph[node]) {
      if (next in distance) continue;
      distance[next] = distance[node] + 1;
      queue.push(next);
    }
  }
  return distance;
}

bfs({ A: ['B', 'C'], B: ['A', 'D'], C: ['A', 'D'], D: ['B', 'C'] }, 'A');
// { A: 0, B: 1, C: 1, D: 2 }
\`\`\`

BFS tìm được đường đi ít cạnh nhất, với thời gian O(V + E). Khi các cạnh có độ dài khác nhau, ít cạnh nhất không còn nghĩa là ngắn nhất. Đi thẳng qua một con đường dài 10 km tệ hơn đi hai đoạn 2 km. Lúc đó ta cần Dijkstra.`, true],
      ['Thuật toán Dijkstra từng bước', 4, `Dijkstra tìm đường đi ngắn nhất từ một đỉnh đến các đỉnh khác trong đồ thị có trọng số không âm.

Ý tưởng: gán khoảng cách tạm thời bằng 0 cho đỉnh xuất phát và vô cực cho các đỉnh còn lại. Lặp lại việc chọn đỉnh chưa thăm có khoảng cách nhỏ nhất, thử đi qua nó tới từng hàng xóm và cập nhật nếu ngắn hơn, rồi đánh dấu đã thăm.

Ví dụ trong video có sáu đỉnh, đi từ A đến F. Các cạnh: A-B 2, A-C 4, B-C 1, B-D 4, B-E 2, C-E 3, D-E 3, D-F 2, E-F 2.

Thăm A: B = 2, C = 4.

Thăm B (2): D = 2 + 4 = 6, E = 2 + 2 = 4, C giảm từ 4 xuống 2 + 1 = 3.

Thăm C (3): tới E mất 3 + 3 = 6, không tốt hơn 4 nên giữ nguyên.

Thăm E (4): F = 4 + 2 = 6. Tới D mất 7, không tốt hơn 6.

Thăm D (6): tới F mất 8, không tốt hơn 6.

Kết quả: đường ngắn nhất là A, B, E, F với tổng độ dài 6.

Vì sao trọng số phải không âm? Khi chọn đỉnh nhỏ nhất, ta khẳng định không còn đường nào ngắn hơn tới nó. Một cạnh âm xuất hiện sau có thể phá vỡ khẳng định đó. Với cạnh âm, hãy dùng Bellman-Ford.

Nguồn video: "Dijkstra's algorithm explained", tác giả Jaakko, giấy phép CC BY 3.0 (https://creativecommons.org/licenses/by/3.0), lấy từ Wikimedia Commons (https://commons.wikimedia.org/wiki/File:Dijkstra_s_algorithm_explained.webm). Video đã được chuyển sang định dạng MP4, nội dung giữ nguyên.`, true, { video: 'algo-02-dijkstra.mp4' }],
      ['Cài đặt Dijkstra bằng JavaScript', 20, `Bản dưới đây ưu tiên dễ đọc. Mỗi vòng quét toàn bộ đỉnh để tìm đỉnh gần nhất, nên thời gian là O(V^2).

\`\`\`js
function dijkstra(graph, start, goal) {
  const distance = Object.fromEntries(Object.keys(graph).map((v) => [v, Infinity]));
  const previous = {};
  const open = new Set(Object.keys(graph));
  distance[start] = 0;
  while (open.size) {
    const node = [...open].reduce((a, b) => (distance[b] < distance[a] ? b : a));
    if (node === goal || distance[node] === Infinity) break;
    open.delete(node);
    for (const [next, weight] of Object.entries(graph[node])) {
      const candidate = distance[node] + weight;
      if (candidate < distance[next]) {
        distance[next] = candidate;
        previous[next] = node;
      }
    }
  }
  const path = [];
  for (let v = goal; v; v = previous[v]) path.unshift(v);
  return { distance: distance[goal], path };
}
\`\`\`

Chạy với đồ thị của bài trước:

\`\`\`js
const graph = {
  A: { B: 2, C: 4 },
  B: { A: 2, C: 1, D: 4, E: 2 },
  C: { A: 4, B: 1, E: 3 },
  D: { B: 4, E: 3, F: 2 },
  E: { B: 2, C: 3, D: 3, F: 2 },
  F: { D: 2, E: 2 },
};
dijkstra(graph, 'A', 'F');
// { distance: 6, path: ['A', 'B', 'E', 'F'] }
\`\`\`

Bảng previous ghi đỉnh đứng trước trên đường tốt nhất, nhờ vậy ta lần ngược từ đích về nguồn để dựng lại đường đi.

Với đồ thị lớn và thưa, thay bước quét bằng hàng đợi ưu tiên (binary heap). Thời gian còn O((V + E) log V), thường viết gọn là O(E log V) khi đồ thị liên thông.

Nếu không có đường tới đích, distance là Infinity và path chỉ chứa đỉnh đích. Mã gọi hàm cần kiểm tra trường hợp này trước khi dùng path.`, true],
      ['Kiểm tra: sắp xếp và đồ thị', 8, null, false, { quiz: [
        { prompt: 'Thuật toán sắp xếp ổn định bảo đảm điều gì?', options: ['Luôn chạy O(n log n)', 'Các phần tử bằng nhau giữ thứ tự ban đầu', 'Không dùng thêm bộ nhớ', 'Không bao giờ đổi chỗ phần tử'], correctIndex: 1, explanation: 'Tính ổn định nói về thứ tự của các phần tử có khóa bằng nhau.' },
        { prompt: 'Mảng gần như đã đúng thứ tự. Thuật toán nào đạt O(n) trong trường hợp này?', options: ['Selection sort', 'Heap sort', 'Insertion sort', 'Merge sort cơ bản'], correctIndex: 2, explanation: 'Insertion sort chỉ cần rất ít lần dịch chuyển khi mảng gần như đã sắp xếp.' },
        { prompt: 'BFS tìm đường đi ngắn nhất theo nghĩa nào?', options: ['Tổng trọng số nhỏ nhất', 'Số cạnh ít nhất', 'Số đỉnh nhiều nhất', 'Trọng số âm nhỏ nhất'], correctIndex: 1, explanation: 'BFS đi theo từng lớp nên tối ưu số cạnh, không xét trọng số.' },
        { prompt: 'Trong ví dụ sáu đỉnh, đường ngắn nhất từ A đến F là gì?', options: ['A, C, E, F', 'A, B, D, F', 'A, B, E, F', 'A, B, C, E, F'], correctIndex: 2, explanation: 'A, B, E, F có tổng 2 + 2 + 2 = 6, ba đường còn lại dài 9, 8 và 8.' },
      ] }],
    ]],
  ],
};
