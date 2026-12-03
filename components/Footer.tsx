"use client";

import { usePathname } from "next/navigation";
import { FaLinkedin, FaGithub, FaInstagram } from "react-icons/fa";

export default function Footer() {
  const isHome = usePathname() === "/";

  return (
    // Feathered blur like the Nav everywhere, except the mobile home page:
    // there it's a solid tinted bar with a top border, so it stands out
    // against the title image.
    <footer
      // Pinned to the bottom of the viewport on desktop (sm+) and on the
      // mobile home page. Other mobile pages: in the page flow, so it only
      // shows once you scroll to the bottom.
      className={`z-40 ${
        isHome ? "fixed" : "relative sm:fixed"
      } bottom-0 left-0 right-0 ${
        isHome
          ? "border-t border-black/10 bg-[var(--background)]/25 backdrop-blur-md sm:border-none sm:bg-transparent sm:backdrop-blur-none"
          : ""
      }`}
    >
      {/* Blurred backing layer, feathered out at the top edge (mirrors Nav) */}
      <div
        className={`absolute inset-0 backdrop-blur-md ${
          isHome ? "hidden sm:block" : ""
        }`}
        style={{
          maskImage:
            "linear-gradient(to top, black 0%, black 55%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to top, black 0%, black 55%, transparent 100%)",
        }}
      />

      {/* Actual footer content -- sits above the blur layer */}
      <div className="relative flex items-center justify-between px-6 py-4 sm:px-10 lg:px-16">
        <a
          href="mailto:jdyuen03@gmail.com"
          className="text-3xl uppercase tracking-[0.2em] transition-opacity hover:opacity-60"
        >
          Connect
        </a>

        <div className="flex gap-6 text-sm">
          <a
            href="https://www.linkedin.com/in/justdanyuen"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn"
            className="text-4xl transition-all duration-200 hover:scale-110 hover:opacity-60"
          >
            <FaLinkedin />
          </a>

          <a
            href="https://github.com/justdanyuen"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            className="text-4xl transition-all duration-200 hover:scale-110 hover:opacity-60"
          >
            <FaGithub />
          </a>

          <a
            href="https://instagram.com/justdanyuen"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            className="text-4xl transition-all duration-200 hover:scale-110 hover:opacity-60"
          >
            <FaInstagram />
          </a>
        </div>
      </div>
    </footer>
  );
}
