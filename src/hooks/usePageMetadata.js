import { useEffect } from "react";

function setMetaContent(name, content) {
  // buat tag meta kalau belum ada, lalu perbarui nilainya untuk layar aktif.
  let meta = document.head.querySelector(`meta[name="${name}"]`);
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = name;
    document.head.append(meta);
  }
  meta.content = content;
}

export function usePageMetadata({
  enabled = true,
  title,
  description,
  robots = "index, follow",
}) {
  // ubah metadata saat judul atau bahasa layar berubah.
  useEffect(() => {
    if (!enabled) return;

    document.title = title;
    setMetaContent("description", description);
    setMetaContent("robots", robots);
  }, [description, enabled, robots, title]);
}
