import { Check, Minus, Plus } from "lucide-react";
import { STORE_AFTER_REQUEST, STORE_COMPARE_ROWS, STORE_FAQ } from "@/lib/storeAnswers";

/** Step 03: DE ProActive vs pay-per-call IT, structural differences only. */
export function StoreCompareTable() {
  return (
    <section className="de-answers-block" aria-labelledby="de-compare-title" data-testid="store-compare">
      <h2 id="de-compare-title" className="de-answers-title">How a ProActive plan compares</h2>
      <table className="de-compare-table">
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">What you get</span></th>
            <th scope="col" className="is-de">DE ProActive</th>
            <th scope="col">Pay-per-call IT</th>
          </tr>
        </thead>
        <tbody>
          {STORE_COMPARE_ROWS.map((row) => (
            <tr key={row.label}>
              <th scope="row">{row.label}</th>
              <td className="is-de">
                <Check className="de-compare-icon is-yes" aria-hidden="true" />
                <span>{row.de}</span>
              </td>
              <td>
                <Minus className="de-compare-icon is-no" aria-hidden="true" />
                <span>{row.payPerCall}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Step 05: what happens after the visitor sends the build. */
export function StoreAfterRequest() {
  return (
    <section className="de-answers-block" aria-labelledby="de-after-title" data-testid="store-after-request">
      <h2 id="de-after-title" className="de-answers-title">What happens after you send it</h2>
      <ol className="de-after-list">
        {STORE_AFTER_REQUEST.map((step, index) => (
          <li key={step.title}>
            <span className="de-after-dot" aria-hidden="true">{index + 1}</span>
            <span className="de-after-when">{step.when}</span>
            <span className="de-after-title">{step.title}</span>
            <span className="de-after-detail">{step.detail}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Step 05: short questions as open-and-close cards. */
export function StoreFaqList() {
  return (
    <section className="de-answers-block" aria-labelledby="de-faq-title" data-testid="store-faq">
      <h2 id="de-faq-title" className="de-answers-title">Questions</h2>
      <div className="de-faq-list">
        {STORE_FAQ.map((item) => (
          <details key={item.q} className="de-faq-item">
            <summary>
              <span>{item.q}</span>
              <Plus className="de-faq-icon" aria-hidden="true" />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
      <a href="/legal/msa" className="de-faq-link" target="_blank" rel="noopener">
        Read the full MSA
      </a>
    </section>
  );
}
