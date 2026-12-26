import type { ReactNode } from 'react'

export interface Fact {
  label: string
  value: ReactNode
  note?: string
  isFailure?: boolean
}

export function FactTable({ title, facts, children }: { title: string; facts: Fact[]; children?: ReactNode }) {
  return (
    <section className="min-w-0">
      <h2 className="mb-2">{title}</h2>
      {facts.length > 0 ? (
        <table className="numeric w-full">
          <tbody>
            {facts.map(({ label, value, note, isFailure }) => (
              <tr key={label} className="border-t border-line align-baseline">
                <th scope="row" className={`py-1.5 pr-4 text-left font-normal ${isFailure ? 'text-failure' : ''}`}>
                  {label}
                </th>
                <td className="py-1.5 text-right wrap-anywhere">{value}</td>
                {note ? <td className="w-20 py-1.5 pl-3 text-right text-muted">{note}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {children}
    </section>
  )
}
