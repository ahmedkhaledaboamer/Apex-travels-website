import { useLanguage } from '../../contexts/LanguageContext';
import { images } from '../../data/images';

type BrandProps = {
  /** Dark backgrounds get the original silver logo; light ones get the dark-lettered variant. */
  onDark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  onClick?: () => void;
};

// The Apex Aora logo is a wide lock-up (mark + wordmark), so it is sized by height.
const logoSize = { sm: 'h-11', md: 'h-14 md:h-16', lg: 'h-24' };

export function Brand({ onDark = false, size = 'md', href = '#home', onClick }: BrandProps) {
  const { t } = useLanguage();
  return (
    <a
      href={href}
      onClick={onClick}
      aria-label={t.brand.homeLink}
      className="inline-flex shrink-0 items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
      <img
        src={onDark ? images.logo : images.logoOnLight}
        alt={t.brand.logoAlt}
        width={647}
        height={286}
        decoding="async"
        className={`${logoSize[size]} w-auto object-contain ${onDark ? 'drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]' : ''}`} />
    </a>);

}
