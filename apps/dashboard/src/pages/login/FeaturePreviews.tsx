import { Fragment } from 'react'

const cardClass = 'w-full max-w-[440px] rounded-2xl bg-cream text-foreground'

const menuItems = [
  { name: 'Margherita Pizza', shortName: 'Margherita', price: 299, available: true, swatch: 'bg-[#f2dcc2]' },
  { name: 'Cold Coffee', shortName: 'Cold Coffee', price: 149, available: true, swatch: 'bg-[#e5c9a8]' },
  { name: 'Paneer Tikka Roll', shortName: 'Tikka Roll', price: 249, available: false, swatch: 'bg-[#ecd0b4]' },
]

export function MenuPreview() {
  return (
    <div className={`${cardClass} flex flex-col gap-3 p-5`}>
      <div className="flex items-center justify-between">
        <strong className="text-[16px] font-bold">Today's menu</strong>
        <span className="rounded-full bg-coffee px-3 py-1.5 text-[12px] font-semibold text-white">
          + Add item
        </span>
      </div>
      {menuItems.map((item) => (
        <div key={item.name} className="flex items-center gap-3 border-t border-sand pt-3">
          <span className={`size-11 shrink-0 rounded-[10px] ${item.swatch}`} />
          <span className="grow text-[14px]">
            <b className="font-bold">{item.name}</b>
            <br />₹{item.price}
          </span>
          <span
            className={`shrink-0 rounded-full px-2.5 py-[5px] text-[12px] font-semibold ${
              item.available
                ? 'bg-success text-success-foreground'
                : 'bg-warning text-warning-foreground'
            }`}
          >
            {item.available ? 'Available' : 'Sold out'}
          </span>
        </div>
      ))}
    </div>
  )
}

export function SheetSyncPreview() {
  return (
    <div className={`${cardClass} flex flex-col gap-3.5 p-5`}>
      <div className="flex gap-2 text-[13px] font-semibold">
        {['Google Sheets', 'Excel'].map((source) => (
          <span
            key={source}
            className="rounded-lg border border-[#b9cba4] bg-[#edf3e3] px-3 py-2 text-[#34492a]"
          >
            {source}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-[2fr_1fr_1fr] gap-px border border-border bg-border text-[13px]">
        {['Item', 'Price', 'Stock'].map((heading) => (
          <b key={heading} className="bg-muted p-[9px] font-bold">
            {heading}
          </b>
        ))}
        {menuItems.map((item) => (
          <Fragment key={item.name}>
            <span className="bg-white p-[9px]">{item.name}</span>
            <span className="bg-white p-[9px]">{item.price}</span>
            <span className="bg-white p-[9px]">{item.available ? 'Yes' : 'No'}</span>
          </Fragment>
        ))}
      </div>
      <div className="flex items-center justify-center gap-2 rounded-[10px] bg-coffee p-3 text-[14px] font-semibold text-white">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 11a8 8 0 0 0-14-5L4 8M4 4v4h4M4 13a8 8 0 0 0 14 5l2-2M20 20v-4h-4" />
        </svg>
        Sync to MenuMins
      </div>
    </div>
  )
}

// Decorative QR lookalike: three finder squares plus a deterministic fill. Not scannable.
function buildSampleQrPath() {
  const size = 21
  const finder = (x: number, y: number) =>
    `M${x} ${y}h7v7h-7z M${x + 1} ${y + 1}v5h5v-5z M${x + 2} ${y + 2}h3v3h-3z `
  let path = finder(0, 0) + finder(14, 0) + finder(0, 14)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)
      if (!inFinder && (x * 7 + y * 11 + x * y * 3) % 5 < 2) path += `M${x} ${y}h1v1h-1z `
    }
  }
  return path
}

const sampleQrPath = buildSampleQrPath()

export function QrPreview() {
  return (
    <div className={`${cardClass} flex items-center justify-center gap-3 p-4 sm:gap-6 sm:p-6`}>
      <div className="rounded-[14px] border border-sand bg-white p-3 sm:p-3.5">
        <svg
          viewBox="0 0 21 21"
          className="size-[116px] sm:size-[168px]"
          shapeRendering="crispEdges"
          role="img"
          aria-label="Sample QR code"
        >
          <path d={sampleQrPath} className="fill-cocoa" />
        </svg>
      </div>
      <div className="flex flex-col items-start gap-2.5">
        <strong className="font-serif text-[24px] sm:text-[28px] font-normal">Table 07</strong>
        <span className="text-[14px] text-muted-foreground">Scan to view menu</span>
        <span className="rounded-lg bg-coffee px-3.5 py-2.5 text-[13px] font-semibold text-white">
          Download
        </span>
        <span className="rounded-lg border border-coffee px-3.5 py-[9px] text-[13px] font-semibold text-secondary-foreground">
          Print
        </span>
      </div>
    </div>
  )
}

export function PhonePreview() {
  return (
    <div className="flex items-center gap-6 max-sm:gap-3">
      <div className="flex h-[296px] w-[160px] shrink-0 sm:w-[190px] flex-col gap-2.5 rounded-[28px] border-[7px] border-[#140b07] bg-cream px-3 py-3.5 text-foreground">
        <strong className="text-[14px] font-bold">Menu · Table 07</strong>
        {menuItems.map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between border-t border-sand pt-2.5 text-[11px]"
          >
            <span>
              <b className="font-bold">{item.shortName}</b>
              <br />₹{item.price}
            </span>
            <span className="rounded-md bg-coffee px-[9px] py-[5px] text-white">Add</span>
          </div>
        ))}
        <span className="mt-auto rounded-lg bg-caramel p-[9px] text-center text-[12px] font-bold">
          View order
        </span>
      </div>
      <div className="flex flex-col gap-3 text-[14px] font-semibold">
        {['Scan the table QR', 'Menu opens on the phone', 'Browse the dishes'].map((step, index) => (
          <span key={step} className="rounded-[10px] bg-cream px-4 py-3 text-foreground max-sm:px-3">
            {index + 1}. {step}
          </span>
        ))}
      </div>
    </div>
  )
}
