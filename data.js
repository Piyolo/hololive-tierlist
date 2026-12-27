// Pre-made Hololive Roster grouped by generation / unit.
// Portraits live in `images/<member.id>.png` (transparent bust-ups, fetched by
// `fetch-images.py`). If an image is missing, the card falls back to `initials`
// over the member's `color`.

const DEFAULT_TIERS = [
  { id: "tier-s", label: "S", color: "#e57373" },
  { id: "tier-a", label: "A", color: "#f0a068" },
  { id: "tier-b", label: "B", color: "#e6c565" },
  { id: "tier-c", label: "C", color: "#9ccc65" },
  { id: "tier-d", label: "D", color: "#64b5f6" },
  { id: "tier-e", label: "E", color: "#9575cd" },
  { id: "tier-f", label: "F", color: "#90a4ae" }
];

const HOLOLIVE_GROUPS = [
  {
    id: "jp-gen0",
    name: "JP Gen 0",
    alumni: false,
    members: [
      { id: "sora", name: "Tokino Sora", initials: "TS", color: "#3b82f6", image: "images/sora.png" },
      { id: "roboco", name: "Roboco-san", initials: "RB", color: "#a855f7", image: "images/roboco.png" },
      { id: "miko", name: "Sakura Miko", initials: "SM", color: "#f472b6", image: "images/miko.png" },
      { id: "suisei", name: "Hoshimachi Suisei", initials: "HS", color: "#2563eb", image: "images/suisei.png" },
      { id: "azki", name: "AZKi", initials: "AZ", color: "#ec4899", image: "images/azki.png" }
    ]
  },
  {
    id: "jp-gen1",
    name: "JP Gen 1",
    alumni: false,
    members: [
      { id: "aki", name: "Aki Rosenthal", initials: "AR", color: "#14b8a6", image: "images/aki.png" },
      { id: "haachama", name: "Akai Haato", initials: "AH", color: "#ef4444", image: "images/haachama.png" },
      { id: "fubuki", name: "Shirakami Fubuki", initials: "FB", color: "#0ea5e9", image: "images/fubuki.png" },
      { id: "matsuri", name: "Natsuiro Matsuri", initials: "NM", color: "#f59e0b", image: "images/matsuri.png" }
    ]
  },
  {
    id: "jp-gen2",
    name: "JP Gen 2",
    alumni: false,
    members: [
      { id: "ayame", name: "Nakiri Ayame", initials: "NA", color: "#dc2626", image: "images/ayame.png" },
      { id: "choco", name: "Yuzuki Choco", initials: "YC", color: "#d946ef", image: "images/choco.png" },
      { id: "subaru", name: "Oozora Subaru", initials: "OS", color: "#eab308", image: "images/subaru.png" }
    ]
  },
  {
    id: "jp-gamers",
    name: "hololive GAMERS",
    alumni: false,
    members: [
      { id: "mio", name: "Ookami Mio", initials: "OM", color: "#dc2626", image: "images/mio.png" },
      { id: "okayu", name: "Nekomata Okayu", initials: "NO", color: "#9333ea", image: "images/okayu.png" },
      { id: "korone", name: "Inugami Korone", initials: "IK", color: "#d97706", image: "images/korone.png" }
    ]
  },
  {
    id: "jp-gen3",
    name: "JP Gen 3 (Fantasy)",
    alumni: false,
    members: [
      { id: "pekora", name: "Usada Pekora", initials: "UP", color: "#38bdf8", image: "images/pekora.png" },
      { id: "flare", name: "Shiranui Flare", initials: "SF", color: "#ea580c", image: "images/flare.png" },
      { id: "noel", name: "Shirogane Noel", initials: "SN", color: "#94a3b8", image: "images/noel.png" },
      { id: "marine", name: "Houshou Marine", initials: "HM", color: "#b91c1c", image: "images/marine.png" }
    ]
  },
  {
    id: "jp-gen4",
    name: "JP Gen 4 (holoForce)",
    alumni: false,
    members: [
      { id: "watame", name: "Tsunomaki Watame", initials: "TW", color: "#fbbf24", image: "images/watame.png" },
      { id: "towa", name: "Tokoyami Towa", initials: "TT", color: "#7c3aed", image: "images/towa.png" },
      { id: "luna", name: "Himemori Luna", initials: "HL", color: "#f472b6", image: "images/luna.png" }
    ]
  },
  {
    id: "jp-gen5",
    name: "JP Gen 5 (NePoLaBo)",
    alumni: false,
    members: [
      { id: "lamy", name: "Yukihana Lamy", initials: "YL", color: "#60a5fa", image: "images/lamy.png" },
      { id: "nene", name: "Momosuzu Nene", initials: "MN", color: "#fb923c", image: "images/nene.png" },
      { id: "botan", name: "Shishiro Botan", initials: "SB", color: "#64748b", image: "images/botan.png" },
      { id: "polka", name: "Omaru Polka", initials: "OP", color: "#e11d48", image: "images/polka.png" }
    ]
  },
  {
    id: "jp-gen6",
    name: "JP Gen 6 (holoX)",
    alumni: false,
    members: [
      { id: "laplus", name: "La+ Darknesss", initials: "L+", color: "#6d28d9", image: "images/laplus.png" },
      { id: "lui", name: "Takane Lui", initials: "TL", color: "#be123c", image: "images/lui.png" },
      { id: "koyori", name: "Hakui Koyori", initials: "HK", color: "#ec4899", image: "images/koyori.png" },
      { id: "iroha", name: "Kazama Iroha", initials: "KI", color: "#10b981", image: "images/iroha.png" }
    ]
  },
  {
    id: "devis-regloss",
    name: "DEV_IS - ReGLOSS",
    alumni: false,
    members: [
      { id: "kanade", name: "Otonose Kanade", initials: "OK", color: "#f59e0b", image: "images/kanade.png" },
      { id: "ririka", name: "Ichijou Ririka", initials: "IR", color: "#f43f5e", image: "images/ririka.png" },
      { id: "raden", name: "Juufuutei Raden", initials: "JR", color: "#334155", image: "images/raden.png" },
      { id: "hajime", name: "Todoroki Hajime", initials: "TH", color: "#6366f1", image: "images/hajime.png" }
    ]
  },
  {
    id: "devis-flowglow",
    name: "DEV_IS - FLOW GLOW",
    alumni: false,
    members: [
      { id: "riona", name: "Isaki Riona", initials: "IR", color: "#ef4444", image: "images/riona.png" },
      { id: "niko", name: "Koganei Niko", initials: "KN", color: "#f97316", image: "images/niko.png" },
      { id: "su", name: "Mizumiya Su", initials: "MS", color: "#06b6d4", image: "images/su.png" },
      { id: "chihaya", name: "Rindo Chihaya", initials: "RC", color: "#14b8a6", image: "images/chihaya.png" },
      { id: "vivi", name: "Kikirara Vivi", initials: "KV", color: "#ec4899", image: "images/vivi.png" }
    ]
  },
  {
    id: "id-area15",
    name: "ID Gen 1 (AREA 15)",
    alumni: false,
    members: [
      { id: "risu", name: "Ayunda Risu", initials: "AR", color: "#d97706", image: "images/risu.png" },
      { id: "moona", name: "Moona Hoshinova", initials: "MH", color: "#7c3aed", image: "images/moona.png" },
      { id: "iofi", name: "Airani Iofifteen", initials: "AI", color: "#22c55e", image: "images/iofi.png" }
    ]
  },
  {
    id: "id-holoro",
    name: "ID Gen 2 (holoro)",
    alumni: false,
    members: [
      { id: "ollie", name: "Kureiji Ollie", initials: "KO", color: "#e11d48", image: "images/ollie.png" },
      { id: "anya", name: "Anya Melfissa", initials: "AM", color: "#eab308", image: "images/anya.png" },
      { id: "reine", name: "Pavolia Reine", initials: "PR", color: "#0284c7", image: "images/reine.png" }
    ]
  },
  {
    id: "id-holoh3ro",
    name: "ID Gen 3 (holoh3ro)",
    alumni: false,
    members: [
      { id: "zeta", name: "Vestia Zeta", initials: "VZ", color: "#64748b", image: "images/zeta.png" },
      { id: "kaela", name: "Kaela Kovalskia", initials: "KK", color: "#f59e0b", image: "images/kaela.png" },
      { id: "kobo", name: "Kobo Kanaeru", initials: "KB", color: "#38bdf8", image: "images/kobo.png" }
    ]
  },
  {
    id: "en-myth",
    name: "EN - Myth",
    alumni: false,
    members: [
      { id: "calli", name: "Mori Calliope", initials: "MC", color: "#be123c", image: "images/calli.png" },
      { id: "kiara", name: "Takanashi Kiara", initials: "TK", color: "#f97316", image: "images/kiara.png" },
      { id: "ina", name: "Ninomae Ina'nis", initials: "IN", color: "#6d28d9", image: "images/ina.png" }
    ]
  },
  {
    id: "en-promise",
    name: "EN - Promise",
    alumni: false,
    members: [
      { id: "irys", name: "IRyS", initials: "IR", color: "#be185d", image: "images/irys.png" },
      { id: "kronii", name: "Ouro Kronii", initials: "OK", color: "#1d4ed8", image: "images/kronii.png" },
      { id: "baelz", name: "Hakos Baelz", initials: "HB", color: "#dc2626", image: "images/baelz.png" }
    ]
  },
  {
    id: "en-advent",
    name: "EN - Advent",
    alumni: false,
    members: [
      { id: "shiori", name: "Shiori Novella", initials: "SN", color: "#475569", image: "images/shiori.png" },
      { id: "bijou", name: "Koseki Bijou", initials: "KJ", color: "#8b5cf6", image: "images/bijou.png" },
      { id: "nerissa", name: "Nerissa Ravencroft", initials: "NR", color: "#1e3a8a", image: "images/nerissa.png" },
      { id: "fuwawa", name: "Fuwawa Abyssgard", initials: "FW", color: "#38bdf8", image: "images/fuwawa.png" },
      { id: "mococo", name: "Mococo Abyssgard", initials: "MC", color: "#f472b6", image: "images/mococo.png" }
    ]
  },
  {
    id: "en-justice",
    name: "EN - Justice",
    alumni: false,
    members: [
      { id: "elizabeth", name: "Elizabeth Rose Bloodflame", initials: "ER", color: "#b91c1c", image: "images/elizabeth.png" },
      { id: "gigi", name: "Gigi Murin", initials: "GM", color: "#d97706", image: "images/gigi.png" },
      { id: "cecilia", name: "Cecilia Immergreen", initials: "CI", color: "#15803d", image: "images/cecilia.png" },
      { id: "raora", name: "Raora Panthera", initials: "RP", color: "#ec4899", image: "images/raora.png" }
    ]
  },
  {
    id: "asobi",
    name: "ASOBI★MAWARI-TAI!",
    alumni: false,
    members: [
      { id: "kyoko", name: "Hyakuto Kyoko", initials: "HK", color: "#f43f5e", image: "images/kyoko.png" },
      { id: "mela", name: "Achichi Mela", initials: "AM", color: "#f97316", image: "images/mela.png" },
      { id: "tsuzuri", name: "Suzuna Tsuzuri", initials: "ST", color: "#0ea5e9", image: "images/tsuzuri.png" },
      { id: "sopia", name: "Sorashina Sopia", initials: "SS", color: "#8b5cf6", image: "images/sopia.png" }
    ]
  },
  {
    id: "alumni",
    name: "Alumni / Affiliates",
    alumni: true,
    members: [
      { id: "gura", name: "Gawr Gura", initials: "GG", color: "#0284c7", image: "images/gura.png" },
      { id: "ame", name: "Watson Amelia", initials: "WA", color: "#ca8a04", image: "images/ame.png" },
      { id: "fauna", name: "Ceres Fauna", initials: "CF", color: "#16a34a", image: "images/fauna.png" },
      { id: "mumei", name: "Nanashi Mumei", initials: "NM", color: "#854d0e", image: "images/mumei.png" },
      { id: "sana", name: "Tsukumo Sana", initials: "TS", color: "#a16207", image: "images/sana.png" },
      { id: "aqua", name: "Minato Aqua", initials: "MA", color: "#a855f7", image: "images/aqua.png" },
      { id: "shion", name: "Murasaki Shion", initials: "MS", color: "#7e22ce", image: "images/shion.png" },
      { id: "chloe", name: "Sakamata Chloe", initials: "SC", color: "#991b1b", image: "images/chloe.png" },
      { id: "kanata", name: "Amane Kanata", initials: "AK", color: "#3b82f6", image: "images/kanata.png" },
      { id: "coco", name: "Kiryu Coco", initials: "KC", color: "#ea580c", image: "images/coco.png" }
    ]
  }
];
