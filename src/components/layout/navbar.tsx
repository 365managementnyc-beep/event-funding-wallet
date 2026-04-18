import Link from "next/link";
import { auth } from "@/lib/auth";

export async function Navbar() {
  const session = await auth();

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">EF</span>
            </div>
            <span className="font-semibold text-gray-900 text-lg">Event Funding Wallet</span>
          </Link>

          <nav className="flex items-center gap-4">
            {session?.user ? (
              <>
                {(session.user.role === "ORGANIZER" || session.user.role === "ADMIN") && (
                  <Link
                    href="/dashboard/organizer"
                    className="text-sm text-gray-600 hover:text-gray-900"
                  >
                    Dashboard
                  </Link>
                )}
                {session.user.role === "ADMIN" && (
                  <Link
                    href="/dashboard/admin"
                    className="text-sm text-gray-600 hover:text-gray-900"
                  >
                    Admin
                  </Link>
                )}
                <div className="flex items-center gap-2 ml-2">
                  <span className="text-sm text-gray-500">{session.user.name}</span>
                  <Link
                    href="/api/auth/signout"
                    className="text-sm text-indigo-600 hover:text-indigo-800"
                  >
                    Sign out
                  </Link>
                </div>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900">
                  Log in
                </Link>
                <Link
                  href="/register"
                  className="text-sm bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                >
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
