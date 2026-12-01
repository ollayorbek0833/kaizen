const SIZE = {
  md: { box: 'h-[30px] w-[30px] rounded-[7px] text-[15px]', rule: 'h-[5px] w-[14px] border-y-[1.5px]' },
  lg: { box: 'h-9 w-9 rounded-lg text-lg', rule: 'h-1.5 w-4 border-y-2' },
};

/** The Kaizen mark: a "K" over the double rule that closes a ledger column. White on the sidebar, green on light pages. */
export function Mark({ tone = 'onBrand', size = 'md' }: { tone?: 'onBrand' | 'onLight'; size?: keyof typeof SIZE }) {
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 flex-col items-center justify-center leading-none font-extrabold ${SIZE[size].box} ${tone === 'onBrand' ? 'bg-white text-brand' : 'bg-brand text-white'}`}>
      K
      <span className={`mt-px block border-current ${SIZE[size].rule}`} />
    </span>
  );
}
