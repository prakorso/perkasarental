import { brand } from "../config/brand";

/** Logo brand. Memakai brand.brandLogo bila ada; jika tidak, placeholder berbasis teks. */
export function BrandMark({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className={`brand${inverse ? " brand--inverse" : ""}`}>
      {brand.brandLogo ? (
        <img className="brand__img" src={brand.brandLogo} alt={brand.brandName} height={40} />
      ) : (
        <>
          <span className="brand__badge" aria-hidden="true">{brand.brandName.trim().charAt(0).toUpperCase()}</span>
          <span className="brand__name">{brand.brandName}</span>
        </>
      )}
    </span>
  );
}
