import { brand } from "../config/brand";

/**
 * Logo Perkasa Rent (lockup resmi: simbol + pembatas + wordmark; tidak digambar ulang).
 * `inverse` = latar gelap. Tanpa logo, jatuh ke badge huruf berbasis teks.
 */
export function BrandMark({ inverse = false }: { inverse?: boolean }) {
  const logo = inverse ? brand.brandLogoInverse ?? brand.brandLogo : brand.brandLogo;
  return (
    <span className={`brand${inverse ? " brand--inverse" : ""}`}>
      {logo ? (
        <img className="brand__img" src={logo} alt={brand.brandName} width={145} height={44} />
      ) : (
        <>
          <span className="brand__badge" aria-hidden="true">{brand.brandName.trim().charAt(0).toUpperCase()}</span>
          <span className="brand__name">{brand.brandName}</span>
        </>
      )}
    </span>
  );
}
