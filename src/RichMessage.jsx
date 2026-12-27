import React from "react";

function safeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch { return ""; }
}

function inlineParts(text, keyPrefix = "part") {
  const pattern = /(\!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s<]+)/g;
  const pieces = String(text).split(pattern);
  return pieces.map((piece, index) => {
    if (!piece) return null;
    let match = piece.match(/^\!\[([^\]]*)\]\(([^)]+)\)$/);
    if (match) {
      const src = safeUrl(match[2]);
      return src ? <a className="rich-image-link" href={src} target="_blank" rel="noopener noreferrer" key={keyPrefix + index}><img className="rich-reply-image" src={src} alt={match[1] || "Image from DivaLiskid AI"} loading="lazy"/><span>Open image ↗</span></a> : null;
    }
    match = piece.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (match) {
      const href = safeUrl(match[2]);
      return href ? <a href={href} target="_blank" rel="noopener noreferrer" key={keyPrefix + index}>{match[1]} ↗</a> : match[1];
    }
    if (/^https?:\/\//.test(piece)) {
      const href = safeUrl(piece.replace(/[),.!?]+$/, ""));
      if (!href) return piece;
      const clean = href;
      if (/\.(mp4|webm|mov)(\?.*)?$/i.test(clean)) return <video className="rich-reply-video" key={keyPrefix + index} controls preload="metadata" playsInline src={clean}/>;
      if (/\.(png|jpe?g|gif|webp|avif)(\?.*)?$/i.test(clean)) return <a className="rich-image-link" href={clean} target="_blank" rel="noopener noreferrer" key={keyPrefix + index}><img className="rich-reply-image" src={clean} alt="Image from DivaLiskid AI" loading="lazy"/></a>;
      const yt = clean.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
      if (yt) return <div className="rich-video-frame" key={keyPrefix + index}><iframe src={"https://www.youtube-nocookie.com/embed/" + yt[1]} title="Video" loading="lazy" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen/></div>;
      return <a href={clean} target="_blank" rel="noopener noreferrer" key={keyPrefix + index}>{piece} ↗</a>;
    }
    match = piece.match(/^\*\*([^*]+)\*\*$/);
    if (match) return <strong key={keyPrefix + index}>{match[1]}</strong>;
    match = piece.match(/^`([^`]+)`$/);
    if (match) return <code key={keyPrefix + index}>{match[1]}</code>;
    return piece;
  });
}

export default function RichMessage({ content = "" }) {
  const blocks = String(content).split(/\n{2,}/);
  return <div className="rich-message">{blocks.map((block, index) => {
    const trimmed = block.trim();
    if (!trimmed) return null;
    const fence = trimmed.match(/^```([\w-]*)\n([\s\S]*?)```$/);
    if (fence) return <pre key={index}><code>{fence[2]}</code></pre>;
    if (/^#{1,3}\s/.test(trimmed)) {
      const level = trimmed.match(/^#+/)[0].length;
      const Tag = "h" + level;
      return <Tag key={index}>{inlineParts(trimmed.replace(/^#{1,3}\s/, ""), "h" + index)}</Tag>;
    }
    if (/^(?:[-*]\s|\d+\.\s)/m.test(trimmed)) {
      const lines = trimmed.split("\n");
      const ordered = /^\d+\.\s/.test(lines[0]);
      const Tag = ordered ? "ol" : "ul";
      return <Tag key={index}>{lines.map((line, i) => <li key={i}>{inlineParts(line.replace(/^(?:[-*]|\d+\.)\s/, ""), "l" + index + "-" + i)}</li>)}</Tag>;
    }
    return <p key={index}>{inlineParts(trimmed.replace(/\n/g, " "), "p" + index)}</p>;
  })}</div>;
}
