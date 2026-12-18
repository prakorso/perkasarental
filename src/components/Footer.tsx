import { brand } from "../config/brand";
import { BrandMark } from "./BrandMark";
import { Icon } from "./Icon";
import { NAV_ITEMS } from "./Header";
import { scrollToId } from "../lib/scroll";

export function Footer() {
  const wa = brand.contactWhatsAppDigits ? `https://wa.me/${brand.contactWhatsAppDigits}` : null;
  return (
    <footer id="tentang-kami" className="footer">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__about">
            <BrandMark inverse />
            <p>{brand.brandTagline}</p>
          </div>
          <nav aria-label="Navigasi footer">
            <h2>Navigasi</h2>
            <ul>
              {NAV_ITEMS.map((n) => (
                <li key={n.id}><a href={`#${n.id}`} onClick={(e) => { e.preventDefault(); scrollToId(n.id); }}>{n.label}</a></li>
              ))}
            </ul>
          </nav>
          <div>
            <h2>Kontak</h2>
            <ul className="footer__contact">
              <li><Icon name="chat" size={20} />{wa ? <a href={wa}>{brand.contactWhatsApp}</a> : <span>{brand.contactWhatsApp}</span>}</li>
              <li><Icon name="mail" size={20} /><a href={`mailto:${brand.brandEmail}`}>{brand.brandEmail}</a></li>
              <li><Icon name="pin" size={20} /><span>{brand.brandLocation}</span></li>
            </ul>
          </div>
          <div className="footer__social">
            <h2>Ikuti Kami</h2>
            <ul>
              {brand.socialLinks.map((s) => (
                <li key={s.label}><a href={s.href} aria-label={s.label}><Icon name={s.icon} size={22} /></a></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="footer__bottom">
          <p>© {new Date().getFullYear()} {brand.brandName}. All rights reserved.</p>
          <p className="footer__legal"><a href={brand.privacyHref}>Kebijakan Privasi</a><span aria-hidden="true">|</span><a href={brand.termsHref}>Syarat &amp; Ketentuan</a></p>
        </div>
      </div>
    </footer>
  );
}
