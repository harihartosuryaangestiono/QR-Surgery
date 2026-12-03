import type { LokasiAnatomi, SisiOperasi } from '../../types/domain';

export function BrandLogoSvg({
  size = 84,
  variant = 'primary',
}: {
  size?: number;
  variant?: 'primary' | 'light';
}) {
  const strokeColor = variant === 'light' ? '#FFFFFF' : '#1E3A8A';
  const fillColor = variant === 'light' ? '#FFFFFF' : '#1E3A8A';
  const innerAccent = variant === 'light' ? '#1E3A8A' : '#FFFFFF';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      role="img"
      aria-label="Logo QR-SURGERY: perisai keselamatan dengan tanda plus medis dan dua tangan melindungi"
    >
      {/* Shield */}
      <path
        d="M60 12L94 25V54C94 77 79 95 60 103C41 95 26 77 26 54V25L60 12Z"
        fill={variant === 'light' ? 'rgba(255,255,255,0.16)' : '#EEF2FF'}
        stroke={strokeColor}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* Heart + Medical Plus */}
      <path
        d="M60 76C60 76 41 64.5 41 49.5C41 41.5 47 36 53.8 36C57.3 36 59.3 37.8 60 39.8C60.7 37.8 62.7 36 66.2 36C73 36 79 41.5 79 49.5C79 64.5 60 76 60 76Z"
        fill={fillColor}
      />
      <rect x="57" y="45" width="6" height="19" rx="2" fill={innerAccent} />
      <rect x="50.5" y="51.5" width="19" height="6" rx="2" fill={innerAccent} />

      {/* Left Cradling Hand */}
      <path
        d="M14 66C14 62.5 16.8 60 20 60C22.4 60 24.4 61.4 25.3 63.6L31 79C33 84.4 37.2 88.6 42.5 91L53 95.5C56 96.8 57.3 100.3 56 103.3C54.7 106.3 51.2 107.6 48.2 106.3L33.5 100C23.8 95.8 16.7 87.2 14.7 76.8L14 66Z"
        fill={fillColor}
      />
      {/* Right Cradling Hand */}
      <path
        d="M106 66C106 62.5 103.2 60 100 60C97.6 60 95.6 61.4 94.7 63.6L89 79C87 84.4 82.8 88.6 77.5 91L67 95.5C64 96.8 62.7 100.3 64 103.3C65.3 106.3 68.8 107.6 71.8 106.3L86.5 100C96.2 95.8 103.3 87.2 105.3 76.8L106 66Z"
        fill={fillColor}
      />
    </svg>
  );
}

export function HeroShieldIllustration() {
  return (
    <svg
      width="74"
      height="74"
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="40" cy="40" r="36" fill="rgba(255,255,255,0.14)" />
      <path
        d="M40 12L63 21V40C63 54.5 53 65.5 40 70C27 65.5 17 54.5 17 40V21L40 12Z"
        fill="#22C55E"
        stroke="#FFFFFF"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <path
        d="M30 40.5L37 47.5L51 33.5"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HospitalSkylineIllustration() {
  return (
    <svg
      viewBox="0 0 360 150"
      fill="none"
      aria-hidden="true"
      className="w-full h-auto opacity-30 pointer-events-none select-none"
    >
      <rect x="24" y="54" width="76" height="96" rx="8" fill="#94A3B8" fillOpacity="0.35" />
      <rect x="120" y="22" width="120" height="128" rx="10" fill="#64748B" fillOpacity="0.35" />
      <rect x="260" y="48" width="76" height="102" rx="8" fill="#94A3B8" fillOpacity="0.35" />
      {/* Hospital cross on center building */}
      <rect x="174" y="36" width="12" height="34" rx="2" fill="#FFFFFF" fillOpacity="0.7" />
      <rect x="163" y="47" width="34" height="12" rx="2" fill="#FFFFFF" fillOpacity="0.7" />
      {/* Windows */}
      <rect x="138" y="84" width="22" height="18" rx="3" fill="#FFFFFF" fillOpacity="0.55" />
      <rect x="169" y="84" width="22" height="18" rx="3" fill="#FFFFFF" fillOpacity="0.55" />
      <rect x="200" y="84" width="22" height="18" rx="3" fill="#FFFFFF" fillOpacity="0.55" />
      <rect x="138" y="112" width="22" height="18" rx="3" fill="#FFFFFF" fillOpacity="0.55" />
      <rect x="169" y="112" width="22" height="18" rx="3" fill="#FFFFFF" fillOpacity="0.55" />
      <rect x="200" y="112" width="22" height="18" rx="3" fill="#FFFFFF" fillOpacity="0.55" />
      <rect x="42" y="74" width="16" height="14" rx="2" fill="#FFFFFF" fillOpacity="0.5" />
      <rect x="66" y="74" width="16" height="14" rx="2" fill="#FFFFFF" fillOpacity="0.5" />
      <rect x="278" y="74" width="16" height="14" rx="2" fill="#FFFFFF" fillOpacity="0.5" />
      <rect x="302" y="74" width="16" height="14" rx="2" fill="#FFFFFF" fillOpacity="0.5" />
    </svg>
  );
}

export function AvatarIllustration({
  avatar,
  name,
  size = 64,
}: {
  avatar?: string | null;
  name?: string | null;
  size?: number;
}) {
  const safeAvatar = typeof avatar === 'string' && avatar.trim() ? avatar : 'male-adult';
  const safeName = typeof name === 'string' && name.trim() ? name : 'Pasien';

  if (safeAvatar.startsWith('data:image/') || safeAvatar.startsWith('http')) {
    return (
      <img
        src={safeAvatar}
        alt={`Foto ${safeName}`}
        width={size}
        height={size}
        className="rounded-full object-cover border-2 border-white/80 shadow-md shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }

  const isNurseFemale = safeAvatar === 'nurse-female';
  const isNurseMale = safeAvatar === 'nurse-male';
  const isFemale = safeAvatar.startsWith('female') || isNurseFemale;
  const isElder = safeAvatar.includes('elder');

  const bgCircle = isNurseFemale || isNurseMale ? '#DCE7FF' : '#E0E7FF';
  const shirtColor = isNurseFemale || isNurseMale ? '#FFFFFF' : isFemale ? '#F97316' : '#3B82F6';
  const hairColor = isElder ? '#CBD5E1' : isFemale ? '#2D2424' : '#334155';
  const skinColor = '#F3C6A5';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      role="img"
      aria-label={`Avatar ${safeName}`}
      className="rounded-full shrink-0 shadow-sm border-2 border-white/80"
    >
      <circle cx="40" cy="40" r="40" fill={bgCircle} />
      {/* Shoulders / Shirt */}
      <path d="M16 78C18 61 28 54 40 54C52 54 62 61 64 78H16Z" fill={shirtColor} />
      {/* Stethoscope or collar for nurse */}
      {isNurseFemale || isNurseMale ? (
        <>
          <path d="M31 55L40 65L49 55" stroke="#3B5BDB" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="40" cy="68" r="3" fill="#1E3A8A" />
        </>
      ) : null}
      {/* Neck */}
      <rect x="35" y="45" width="10" height="12" rx="5" fill={skinColor} />
      {/* Hair back for female */}
      {isFemale ? (
        <path
          d="M23 36C23 23 30 16 40 16C50 16 57 23 57 36V52C57 54 54 55 51 54H29C26 55 23 54 23 52V36Z"
          fill={hairColor}
        />
      ) : null}
      {/* Face */}
      <circle cx="40" cy="34" r="14.5" fill={skinColor} />
      {/* Hair front */}
      {isFemale ? (
        <path d="M25.5 32C26.5 22 33 18 40 18C47 18 53.5 22 54.5 32C49 26 31 26 25.5 32Z" fill={hairColor} />
      ) : (
        <path d="M25.5 31C26 21 32.5 17 40 17C47.5 17 54 21 54.5 31C50 25 30 25 25.5 31Z" fill={hairColor} />
      )}
      {/* Nurse Cap */}
      {isNurseFemale ? (
        <g>
          <path d="M28 19L32 10H48L52 19H28Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="38.5" y="12" width="3" height="5" rx="0.8" fill="#16A34A" />
          <rect x="37.5" y="13" width="5" height="3" rx="0.8" fill="#16A34A" />
        </g>
      ) : null}
      {/* Eyes & Smile */}
      <circle cx="35" cy="34.5" r="1.7" fill="#1E293B" />
      <circle cx="45" cy="34.5" r="1.7" fill="#1E293B" />
      <path d="M36 40.5C37.5 42.5 42.5 42.5 44 40.5" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Interactive Posterior (Back-View) Anatomical Surgical Site Illustration.
 * Posterior orientation ("Tampak belakang pasien"):
 * - Patient's LEFT ("Kiri") is on the LEFT side of the screen.
 * - Patient's RIGHT ("Kanan") is on the RIGHT side of the screen.
 */
export function AnatomyBodyIllustration({
  lokasi,
  selectedSide,
  expectedSide,
}: {
  lokasi: LokasiAnatomi;
  selectedSide: SisiOperasi | null;
  expectedSide: SisiOperasi;
}) {
  const isUpper =
    lokasi === 'Bahu' ||
    lokasi === 'Pergelangan Tangan' ||
    lokasi === 'Kepala' ||
    lokasi === 'Mata';
  const isTorso = lokasi === 'Kandung Empedu' || lokasi === 'Pinggul' || lokasi === 'Lainnya';

  const getMarkerPosition = (side: SisiOperasi | null): { cx: number; cy: number } | null => {
    if (!side) return null;
    // Posterior view: Kiri = left side of screen, Kanan = right side of screen
    const isLeftOnScreen = side === 'Kiri';
    const isCenter = side === 'Tengah';

    switch (lokasi) {
      case 'Lutut':
        return { cx: isLeftOnScreen ? 130 : 190, cy: 120 };
      case 'Pinggul':
        return { cx: isLeftOnScreen ? 136 : 184, cy: 118 };
      case 'Pergelangan Tangan':
        return { cx: isLeftOnScreen ? 96 : 224, cy: 156 };
      case 'Bahu':
        return { cx: isLeftOnScreen ? 114 : 206, cy: 76 };
      case 'Kandung Empedu':
        return { cx: isLeftOnScreen ? 142 : 178, cy: 118 };
      case 'Mata':
        return { cx: isLeftOnScreen ? 150 : 170, cy: 40 };
      case 'Kepala':
        return { cx: isCenter ? 160 : isLeftOnScreen ? 146 : 174, cy: 34 };
      default:
        return { cx: isCenter ? 160 : isLeftOnScreen ? 138 : 182, cy: 115 };
    }
  };

  const activePoint = getMarkerPosition(selectedSide);
  const isMismatch = selectedSide !== null && selectedSide !== expectedSide;
  const markerColor = isMismatch ? '#DC2626' : '#16A34A';

  return (
    <div className="relative flex flex-col items-center w-full gap-2">
      <span className="inline-flex items-center px-3 py-1 rounded-full med-card-muted text-[11px] font-extrabold tracking-wide text-[var(--brand-accent-text)]">
        Tampak belakang pasien
      </span>

      <svg
        viewBox="0 0 320 232"
        className="w-full max-w-[300px] h-auto"
        role="img"
        aria-label={`Ilustrasi tampak belakang pasien pada ${lokasi}. Kiri di sisi kiri, Kanan di sisi kanan. ${
          selectedSide
            ? `Sisi dipilih: ${selectedSide}.`
            : 'Belum ada sisi operasi dipilih.'
        }`}
      >
        <defs>
          <radialGradient id="pulseGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={markerColor} stopOpacity="0.65" />
            <stop offset="100%" stopColor={markerColor} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Posterior Orientation Labels: KIRI on left, KANAN on right */}
        <text
          x="104"
          y="20"
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="800"
          fill="currentColor"
          opacity="0.75"
        >
          KIRI
        </text>
        <text
          x="216"
          y="20"
          textAnchor="middle"
          fontSize="11.5"
          fontWeight="800"
          fill="currentColor"
          opacity="0.75"
        >
          KANAN
        </text>

        {!isUpper && !isTorso ? (
          /* Posterior Lower Limbs (Back of Knees + Calves + Achilles + Heels) */
          <g>
            {/* Left Leg (KIRI — left side of screen) */}
            {/* Thigh & Calf */}
            <path
              d="M112 30L148 30L146 112C148 122 150 138 147 156L142 188H120L115 156C112 138 113 122 114 112Z"
              fill="#F3C6A5"
              stroke="#C68E68"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Popliteal Crease (lipatan belakang lutut kiri) */}
            <path d="M117 115Q130 120 143 115" stroke="#B67852" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M119 122Q130 125 141 122" stroke="#B67852" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            {/* Calf muscle & Achilles tendon shadow */}
            <path d="M123 136Q130 156 131 182" stroke="#D49A74" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            {/* Left Heel (tumit belakang) */}
            <path
              d="M118 188H144L147 206C147 214 139 218 131 218C123 218 115 214 115 206Z"
              fill="#E5B08C"
              stroke="#C68E68"
              strokeWidth="2"
            />
            <path d="M122 206Q131 212 140 206" stroke="#B67852" strokeWidth="1.8" fill="none" strokeLinecap="round" />

            {/* Right Leg (KANAN — right side of screen) */}
            {/* Thigh & Calf */}
            <path
              d="M172 30L208 30L206 112C207 122 208 138 205 156L200 188H178L173 156C170 138 172 122 174 112Z"
              fill="#F3C6A5"
              stroke="#C68E68"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Popliteal Crease (lipatan belakang lutut kanan) */}
            <path d="M177 115Q190 120 203 115" stroke="#B67852" strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M179 122Q190 125 201 122" stroke="#B67852" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            {/* Calf muscle & Achilles tendon shadow */}
            <path d="M197 136Q190 156 189 182" stroke="#D49A74" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            {/* Right Heel (tumit belakang) */}
            <path
              d="M176 188H202L205 206C205 214 197 218 189 218C181 218 173 214 173 206Z"
              fill="#E5B08C"
              stroke="#C68E68"
              strokeWidth="2"
            />
            <path d="M180 206Q189 212 198 206" stroke="#B67852" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        ) : (
          /* Posterior Upper Body / Full Back View */
          <g>
            {/* Back of Head (hair) */}
            <circle cx="160" cy="40" r="19" fill="#475569" stroke="#334155" strokeWidth="2" />
            {/* Neck */}
            <rect x="152" y="57" width="16" height="10" fill="#F3C6A5" />
            {/* Back / Torso */}
            <path
              d="M116 70C116 64 134 64 160 64C186 64 204 64 204 70L198 148H122L116 70Z"
              fill="#DBEAFE"
              stroke="#3B5BDB"
              strokeWidth="2"
            />
            {/* Spine line */}
            <line x1="160" y1="70" x2="160" y2="142" stroke="#93C5FD" strokeWidth="2" strokeDasharray="3 3" />
            {/* Arms */}
            <path
              d="M116 72L92 158L104 162L122 92"
              fill="#F3C6A5"
              stroke="#C68E68"
              strokeWidth="2"
            />
            <path
              d="M204 72L228 158L216 162L198 92"
              fill="#F3C6A5"
              stroke="#C68E68"
              strokeWidth="2"
            />
            {/* Hips / Posterior Legs */}
            <path d="M122 148H156L153 202H125Z" fill="#93C5FD" stroke="#3B5BDB" strokeWidth="1.8" />
            <path d="M164 148H198L195 202H167Z" fill="#93C5FD" stroke="#3B5BDB" strokeWidth="1.8" />
          </g>
        )}

        {/* Zoom / Status Callout Badge */}
        <g>
          <circle
            cx="46"
            cy="72"
            r="34"
            fill="#FFFFFF"
            stroke={selectedSide ? markerColor : '#94A3B8'}
            strokeWidth="3"
          />
          <text
            x="46"
            y="68"
            textAnchor="middle"
            fontSize="9"
            fontWeight="700"
            fill="#1E293B"
          >
            {lokasi}
          </text>
          <text
            x="46"
            y="83"
            textAnchor="middle"
            fontSize="10"
            fontWeight="800"
            fill={selectedSide ? markerColor : '#64748B'}
          >
            {selectedSide ? `Sisi ${selectedSide}` : 'Pilih Sisi'}
          </text>
        </g>

        {/* Active Site Marker (always synced with selectedSide) */}
        {activePoint ? (
          <g>
            <line
              x1="78"
              y1="78"
              x2={activePoint.cx}
              y2={activePoint.cy}
              stroke={markerColor}
              strokeWidth="1.8"
              strokeDasharray="4 3"
            />
            <circle cx={activePoint.cx} cy={activePoint.cy} r="22" fill="url(#pulseGlow)">
              <animate
                attributeName="r"
                values="14;24;14"
                dur="1.6s"
                repeatCount="indefinite"
              />
            </circle>
            <circle
              cx={activePoint.cx}
              cy={activePoint.cy}
              r="9"
              fill={markerColor}
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
          </g>
        ) : null}
      </svg>
    </div>
  );
}
