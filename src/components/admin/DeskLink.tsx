import Link from "next/link";

/** Sits under the CMS navigation: the desk is one click away, same login. */
export function DeskLink() {
  return (
    <div style={{ padding: "12px 16px 0" }}>
      <Link
        href="/desk"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "8px 10px",
          borderRadius: 8,
          border: "1px solid rgba(242,240,234,0.14)",
          color: "inherit",
          textDecoration: "none",
          fontSize: 13,
        }}
      >
        <span aria-hidden>↗</span>
        Social desk
      </Link>
    </div>
  );
}

export default DeskLink;
