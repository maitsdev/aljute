import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="text-7xl font-extrabold text-gold-500">404</p>
      <h1 className="mt-4 text-2xl font-extrabold text-navy-900">الصفحة غير موجودة · Page not found</h1>
      <div className="mt-8 flex justify-center gap-3"><Link href="/ar" className="btn-navy">الرئيسية</Link><Link href="/en" className="btn-outline">Home</Link></div>
    </div>
  );
}
