import type { ReactNode } from 'react'

export interface Fact {
  label: string
  value: ReactNode
}

export function FactTable({ title, facts, children }: { title: string; facts: Fact[]; children?: ReactNode }) {
  return (
    <section className="panel min-w-0">
      <h2 className="mb-2">{title}</h2>
      {facts.length > 0 ? (
        <table className="numeric w-full">
          <tbody>
            {facts.map(({ label, value }) => (
              <tr key={label} className="border-t border-line align-baseline">
                <th scope="row" className="py-1.5 pr-4 text-left font-normal">
                  {label}
                </th>
                <td className="py-1.5 text-right wrap-anywhere">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {children}
    </section>
  )
}
