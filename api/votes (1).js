import { load } from "cheerio";

const SOURCE = "https://lansongxanh.1vote.vn/";
const normalize = (s = "") => s.replace(/\s+/g, " ").trim();
const numberFrom = (s) => {
  const m = normalize(s).match(/(?:^|\s)(\d{1,3}(?:[.,]\d{3})+|\d+)(?:\s|$)/);
  return m ? Number(m[1].replace(/[.,]/g, "")) : null;
};

function categoryFor($, node) {
  const headings = $("h1,h2,h3,h4,[role=heading]").toArray();
  let best = "";
  let bestDist = Infinity;
  for (const h of headings) {
    const t = normalize($(h).text()).toUpperCase();
    if (!/(NAM CA SĨ|NỮ CA SĨ)/.test(t)) continue;
    const d = Math.abs($(h).index() - $(node).index());
    if (d < bestDist) { bestDist = d; best = t; }
  }
  if (best.includes("NỮ CA SĨ")) return "Nữ ca sĩ/Rapper";
  if (best.includes("NAM CA SĨ")) return "Nam ca sĩ/Rapper";
  return "";
}

function parseCards($) {
  const out = [];
  const seen = new Set();
  $("img[alt]").each((_, img) => {
    const name = normalize($(img).attr("alt"));
    if (!name || name.length < 2 || /eventista|làn sóng xanh|image/i.test(name)) return;
    let el = $(img);
    for (let depth = 0; depth < 9 && el.length; depth++, el = el.parent()) {
      const txt = normalize(el.text());
      if (!txt || txt.length > 1800 || !/bình chọn/i.test(txt)) continue;
      const nums = [...txt.matchAll(/(?:^|\s)(\d{1,3}(?:[.,]\d{3})+|\d+)(?=\s|$)/g)]
        .map(m => Number(m[1].replace(/[.,]/g, "")))
        .filter(n => Number.isFinite(n));
      if (!nums.length) continue;
      const score = nums.find(n => n >= 0);
      const category = categoryFor($, el);
      if (!category) continue;
      const key = `${category}|${name}`;
      if (seen.has(key)) break;
      seen.add(key);
      out.push({ category, name, score, rank: null });
      break;
    }
  });
  return out;
}

function parseFromVisibleText($) {
  const text = normalize($("body").text());
  const names = [
    "Quang Hùng MasterD","HIEUTHUHAI","Cody Nam Võ","CAPTAIN BOY","KHOI VU","HYO","Sơn.K","VƯƠNG BÌNH","HURRYKNG","Dương Domic",
    "IVAN","JSOL","RHYDER","Hồ Đông Quan","CONGB","Wren Evans","Pháp Kiều","buitruonglinh","WEAN","COOLKID","Xuân Định KY","14 Casper","Mason Nguyễn","Toki Thành Thỏ","GREY D","Jaysonlei","Hà An Huy","K.O","Thái Lê Minh Hiếu","Hoàng Dũng","Jun Phạm","Quân A.P","Thơm (Da LAB)","Ali Hoàng Dương","Dangrangto","Hoàng Tôn","Cheng","Low G","Trúc Nhân","Thể Thiên","OSAD","Trịnh Thăng Bình","ERIK","MONO","OgeNus","Đông Hùng","Đinh Mạnh Ninh","Thanh Duy","Nhâm Phương Nam","Bùi Công Nam","Thỏ (Da LAB)","SOOBIN","Đạt G","Tăng Duy Tân","Anh Tú","Thai VG","obito","Song Luân","Vương Anh Tú","Minh Huy","Will","Đen","It's CHARLES.","Quốc Thiên","Phan Mạnh Quỳnh","Hustlang Robber","Nguyễn Hùng","Tuấn Cry","Hngle","Rhymastic","JustaTee","Kai Đinh","Ricky Star","BigDaddy","Binz",
    "Phương Mỹ Chi","LYHAN","Lamoon","Phùng Khánh Linh","Juky San","Thiều Bảo Trâm","Maiquinn","Yeolan","Muộii","Tóc Tiên","Phương Ly","Đào Tử A1J","Võ Thu Hà","PiaLinh","Chi Pu","Hương Tràm","Pháo","Bảo Anh","Kiều Anh","VSTRA","Thùy Chi","MIN","Ngô Lan Hương","Hòa Minzy","Hoàng Thùy Linh","Phí Phương Anh","Pinny"
  ];
  const result = [];
  for (const name of names) {
    const at = text.indexOf(name);
    if (at < 0) continue;
    const tail = text.slice(at + name.length, at + name.length + 100);
    const score = numberFrom(tail);
    if (score === null) continue;
    const category = ["Phương Mỹ Chi","LYHAN","Lamoon","Phùng Khánh Linh","Juky San","Thiều Bảo Trâm","Maiquinn","Yeolan","Muộii","Tóc Tiên","Phương Ly","Đào Tử A1J","Võ Thu Hà","PiaLinh","Chi Pu","Hương Tràm","Pháo","Bảo Anh","Kiều Anh","VSTRA","Thùy Chi","MIN","Ngô Lan Hương","Hòa Minzy","Hoàng Thùy Linh","Phí Phương Anh","Pinny"].includes(name) ? "Nữ ca sĩ/Rapper" : "Nam ca sĩ/Rapper";
    result.push({ category, name, score, rank: null });
  }
  return result;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  try {
    const response = await fetch(SOURCE, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; EventistaVoteTracker/1.0)", "accept": "text/html,application/xhtml+xml" },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) throw new Error(`Nguồn trả về HTTP ${response.status}`);
    const html = await response.text();
    const $ = load(html);
    let entries = parseCards($);
    if (entries.length < 5) entries = parseFromVisibleText($);
    if (!entries.length) {
      return res.status(502).json({
        error: "Trang nguồn không trả dữ liệu bảng bình chọn trong HTML mà máy chủ đọc được. Có thể dữ liệu được tải bằng API JavaScript hoặc có lớp chống bot.",
        source: SOURCE,
        diagnostic: { htmlBytes: html.length, title: $("title").text() }
      });
    }
    const groups = {
      "Nam ca sĩ/Rapper": entries.filter(x => x.category === "Nam ca sĩ/Rapper").sort((a,b) => b.score-a.score),
      "Nữ ca sĩ/Rapper": entries.filter(x => x.category === "Nữ ca sĩ/Rapper").sort((a,b) => b.score-a.score)
    };
    for (const key of Object.keys(groups)) groups[key].forEach((x,i) => x.rank = i+1);
    return res.status(200).json({
      source: SOURCE,
      fetchedAt: new Date().toISOString(),
      refreshSeconds: 60,
      totalArtists: entries.length,
      groups
    });
  } catch (e) {
    return res.status(502).json({ error: e.message || "Không đọc được website nguồn", source: SOURCE });
  }
}
