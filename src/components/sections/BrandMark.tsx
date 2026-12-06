import { siteUrl } from "@/content/site";
import styles from "./nav.module.css";

const upperFlourish =
  "M 480 143 C 395 109, 276 157, 220 210 C 179 249, 159 292, 175 325 " +
  "C 206 381, 309 354, 376 308 C 459 251, 535 165, 611 122 " +
  "C 636 108, 657 99, 670 105";

export function Monogram({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="50 24 406 185" aria-hidden="true" fill="currentColor">
      {/* Preserve the traced S's loop and crossing positions with tapered calligraphic strokes. */}
      <path
        d="M 55 203 C 98 185 145 161 184 135 C 226 106 252 75 264 51
           C 272 33 267 27 253 29 C 238 30 227 47 221 67
           C 216 85 218 103 217 122 C 216 151 207 178 188 192
           C 175 202 155 204 139 197 C 112 187 86 154 79 118
           C 77 116 76 118 77 122 C 82 156 104 188 131 201
           C 149 209 172 208 190 198 C 215 184 224 153 224 122
           C 225 102 223 84 227 68 C 232 49 243 34 254 32
           C 264 29 268 36 262 50 C 250 74 222 104 182 132
           C 143 158 97 182 55 203 Z"
      />
      <path
        d="M 77 117 C 79 129 90 139 105 144 C 119 149 134 150 145 149
           C 179 147 206 136 232 135 C 248 134 260 137 270 139
           L 270 140.5 C 260 139 248 136 232 137 C 206 138 177 150 145 152
           C 131 153 116 152 104 148 C 88 144 77 133 77 117 Z"
      />
      <path
        d={upperFlourish}
        transform="translate(65 42) scale(.236)"
        fill="none"
        stroke="currentColor"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 202 186 C 224 169, 244 173, 265 176 C 270 177, 274 177, 277 176"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <g transform="translate(256 9) scale(.236)" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
        <path
          d={`${upperFlourish}
             M 255 418 C 229 394, 199 405, 176 420 C 91 470, 37 553, 43 639
             C 42 678, 79 709, 125 712 C 149 714, 178 709, 207 699
             M 255 418 C 204 450, 147 517, 127 601 C 121 622, 124 632, 139 630
             M 255 418 C 332 358, 405 336, 451 351 C 472 357, 490 371, 502 387`}
          fill="none"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path d="M 123 630 C 149 638 189 610 220 575 C 252 539 281 478 269 440
                 C 266 430 260 421 251 415 C 268 437 260 474 248 504
                 C 224 562 167 624 135 628 Z" />
        <path d="M 129 713 C 202 718 295 679 357 622 C 438 550 472 453 515 362
                 C 570 244 619 133 671 105 C 618 120 546 232 496 332
                 C 451 419 414 526 346 604 C 282 673 200 709 129 713 Z" />
        <path d="M 493 356 C 548 348 607 281 659 221 C 721 150 785 101 818 106
                 C 837 108 846 115 845 127 C 844 143 834 171 823 168
                 C 812 166 817 148 828 137 C 834 131 841 124 842 121
                 C 831 101 801 110 779 123 C 740 146 694 193 660 237
                 C 608 305 556 370 493 356 Z" />
        <path d="M 484 371 C 510 393 527 434 514 491 C 488 609 368 737 245 783
                 C 187 806 143 806 115 799 C 167 805 214 790 256 769
                 C 370 712 480 592 509 484 C 521 439 513 399 484 371 Z" />
        <path d="M 502 354 C 535 357 550 388 561 433 C 579 500 587 586 602 637
                 C 612 673 629 695 656 720 C 626 702 603 678 586 644
                 C 568 606 568 556 563 505 C 559 443 551 370 502 354 Z" />
        <path
          d="M 634 701 C 678 744 730 754 775 758 C 813 761 846 758 840 737
             C 833 704 757 683 704 685 C 651 685 618 702 588 720
             C 548 746 511 785 526 835"
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function BrandMark() {
  const domain = siteUrl.replace(/^https?:\/\//, "");

  return (
    <div className={styles.brand}>
      <Monogram className={styles.monogram} />
      <span className={styles.brandDivider} aria-hidden="true" />
      <span className={styles.brandDomain}>{domain}</span>
      <span className={`${styles.brandDivider} ${styles.brandDividerTitle}`} aria-hidden="true" />
      <span className={styles.brandTitle}>Engineering Portfolio</span>
    </div>
  );
}
