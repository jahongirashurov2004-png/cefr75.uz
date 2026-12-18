import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="text-5xl font-bold text-brand-600">404</p>
      <Link href="/" className="mt-6 inline-block font-semibold text-brand-700 hover:underline">
        CEFR75.uz →
      </Link>
    </div>
  );
}
