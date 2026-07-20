import Link from "next/link";

export default function Unauthorized() {
  return (
    <div style={{ maxWidth: 500, margin: "100px auto", textAlign: "center", fontFamily: "sans-serif" }}>
      <h1>403 - Unauthorized</h1>
      <p>You don&apos;t have permission to access this page.</p>
      <Link href="/login">Back to Login</Link>
    </div>
  );
}
