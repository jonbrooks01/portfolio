import Header from "../components/Header";
import RouteDemo from "../components/RouteDemo";
import FraudDemo from "../components/FraudDemo";
import { projects } from "../data/portfolio";

function CaseStudy({ id, lead, facts, children }) {
  const index = projects.findIndex((p) => p.id === id);
  const project = projects[index];
  const next = projects[(index + 1) % projects.length];
  return (
    <>
      <header className="case-head">
        <Header />
        <div className="wrap">
          <h1>{project.title}</h1>
          <p className="intro">{lead}</p>
        </div>
      </header>
      <main id="main" className="wrap case">
        <dl className="facts">
          {facts.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
          {project.url && <div><dt>Code</dt><dd><a href={project.url}>Package-Delivery on GitHub</a></dd></div>}
        </dl>
        {children}
        <p className="next">Next project: <a href={next.path}>{next.title}</a></p>
      </main>
    </>
  );
}

export function DeliveryPage() {
  return (
    <CaseStudy
      id="delivery"
      lead="Forty packages, three trucks, two drivers, and a 140-mile limit. The program loads and routes the day in 123.3 miles with no missed deadlines."
      facts={[["Built with", "Python, with a hash table written from scratch"], ["Tested with", "27 automated tests"], ["Course", "WGU C950, Data Structures and Algorithms II"]]}
    >
      <h2>Try it</h2>
      <RouteDemo />

      <h2>Why it is hard</h2>
      <p>Finding short routes is only part of the job. The rules get in each other's way:</p>
      <ul>
        <li>Fourteen packages have deadlines. One is due at 9:00 and the rest at 10:30.</li>
        <li>Four packages are on a late flight and can't be loaded before 9:05. Two of those are due at 10:30.</li>
        <li>Six packages have to travel together, but the manifest only says so through three overlapping notes.</li>
        <li>One address is wrong until 10:20.</li>
        <li>There are only two drivers, so the third truck has to wait for one to come back.</li>
      </ul>

      <h2>How it works</h2>
      <p><strong>Loading comes first.</strong> The packages with the fewest options are placed first, so nothing has to be moved later. A union-find structure turns the overlapping notes into one group of six, whatever order the notes are read in.</p>
      <p><strong>Routing happens one stop at a time.</strong> Each truck heads for the nearest stop, but first checks whether it could still reach every remaining deadline from there. If it couldn't, it goes to the most urgent stop instead.</p>
      <p><strong>Status is worked out, not logged.</strong> Each package keeps a few timestamps, so the program can answer "where was package 9 at 9:00?" for any moment of the day.</p>

      <h2>Where it breaks</h2>
      <p>At the assigned 18 mph, the deadline check never has to step in. The nearest stop is always safe. To see whether the check earns its place, slow the trucks down:</p>
      <div className="table-scroll" tabIndex="0" role="region" aria-label="Results by truck speed">
        <table>
          <thead><tr><th scope="col">Truck speed</th><th scope="col">With the check</th><th scope="col">Nearest stop only</th></tr></thead>
          <tbody>
            <tr><th scope="row">12.4 to 18 mph</th><td>123.3 miles, none late</td><td>123.3 miles, none late</td></tr>
            <tr><th scope="row">12.3 mph</th><td>131.0 miles, none late</td><td>123.3 miles, 1 late</td></tr>
            <tr><th scope="row">11 mph</th><td>130.5 miles, 1 late</td><td>123.3 miles, 1 late</td></tr>
            <tr><th scope="row">10 mph</th><td>132.8 miles, 3 late</td><td>123.3 miles, 1 late</td></tr>
          </tbody>
        </table>
      </div>
      <p>So the plan can lose almost a third of its speed before anything is late. At 12.3 mph the check saves the day for 7.7 extra miles. Slower than that, chasing the most urgent stop makes things worse, because one detour delays everything behind it.</p>

      <h2>What I would change</h2>
      <p>Trucks are loaded once and never reconsidered. A second pass that swaps packages between trucks, or that weighs all the late stops together instead of only the most urgent one, is where I would look next.</p>
      <p className="aside">The demo is a JavaScript version of the Python routing code. Its tests compare it with the Python program's results at five speeds.</p>
    </CaseStudy>
  );
}

export function FraudPage() {
  return (
    <CaseStudy
      id="fraud"
      lead="A model that never flags anything would be right 99.9% of the time here, and useless. That makes this a problem about choosing the right measure."
      facts={[["Built with", "Python and scikit-learn"], ["Data", "987,218 synthetic card transactions from IBM's TabFormer set, 992 of them fraud"], ["Course", "WGU D683, Advanced AI and ML"]]}
    >
      <h2>The result</h2>
      <FraudDemo />

      <h2>How it works</h2>
      <p>The data is cleaned, duplicates are removed, and text columns are turned into numbers. One fifth is set aside for testing, with the same share of fraud as the rest.</p>
      <p>The model is a random forest of 200 decision trees. Because fraud is so rare, each fraud case counts for more during training. Otherwise the model could do well by ignoring it.</p>

      <h2>Accuracy hides the problem</h2>
      <p>The model is 99.95% accurate, which sounds finished. It still misses 80 of the 198 fraud cases. I judged it on two questions instead: how much of the fraud does it catch, and how often is it right when it raises a flag?</p>

      <h2>What tuning did</h2>
      <p>I tested eight combinations of settings with 5-fold cross-validation. The best one looked better in those tests, with an F1 score of 0.654 against 0.638. F1 combines both questions into one number.</p>
      <p>On the test data the gain disappeared. The tuned model caught 3 more fraud cases but raised 8 more false alarms, and F1 slipped from 0.724 to 0.718. Which model is better depends on whether a missed fraud costs more than a blocked customer.</p>

      <h2>Limits</h2>
      <p>The transactions are synthetic, so these numbers say nothing certain about real cards. A real system would also need to be retrained as fraud changes, and checked by people before it blocks anyone.</p>
    </CaseStudy>
  );
}

export function DebtPage() {
  return (
    <CaseStudy
      id="debt"
      lead="Most budget apps show where the money went. This one works out where it has to go next, and when the debt ends."
      facts={[["Built with", "JavaScript, HTML, and CSS, with no framework"], ["Data in the demo", "Made up, and never leaves your browser"], ["Help", "Built with Claude, an AI assistant"]]}
    >
      <p className="demo-link"><a className="button" href="/demos/debt-tracker/">Open the live demo</a></p>
      <a href="/demos/debt-tracker/">
        <img src="/images/debt-tracker.jpg" alt="Open the Debt Tracker demo, which shows a chart of total owed falling to zero" width="1400" height="896" />
      </a>

      <h2>Try these first</h2>
      <ul>
        <li>On What-if, add a one-time extra payment and watch the debt-free date move.</li>
        <li>On Payday, change a paycheck and see how much is safe to put toward debt.</li>
        <li>On Spending, load the sample transactions and let the app sort them.</li>
        <li>On Debts, change the payoff order.</li>
      </ul>

      <h2>How the payoff plan works</h2>
      <p>The app plays out each coming month in order. Interest is added, every open debt gets its minimum, and whatever is left of the monthly budget goes to the first debt on the list. When a debt is gone, its minimum moves to the next one.</p>
      <p>The same function runs for the current path and for a what-if, so the two can always be compared fairly. It also handles rates that change when a promotion ends.</p>

      <h2>What each paycheck has to cover</h2>
      <p>A monthly budget can balance and still leave you short in the second week. The payday view looks two pay periods ahead. If the next one can't cover its own bills, it holds money back from this one before calling anything extra.</p>

      <h2>Sorting pasted transactions</h2>
      <p>Pasted bank lines are matched to a spending category, a bill, or a debt. If a name isn't recognized, the app looks for an unpaid bill with the same amount and a nearby due date. It flags guesses for review, skips lines that are already saved, and remembers corrections.</p>

      <h2>Keeping private data out</h2>
      <p>An app like this holds the kind of details nobody should publish. For this demo, the database was replaced with a small in-memory store and every person, lender, store, and amount was invented. The page's security policy also blocks it from contacting any other site.</p>
    </CaseStudy>
  );
}

export function KitchenPage() {
  return (
    <CaseStudy
      id="kitchen"
      lead="Pick how many meals and how many people. The app plans the week and writes one shopping list for all of it."
      facts={[["Built with", "JavaScript, HTML, and CSS, with no framework or build step"], ["Recipes", "958, all gluten-free"], ["Help", "Built with Claude, an AI assistant"]]}
    >
      <img src="/images/lean-kitchen.jpg" alt="The Lean Kitchen's planner showing a week of meals" width="1400" height="896" />

      <h2>What it does</h2>
      <ul>
        <li>Plans meals by protein and number of people. You can lock the ones you like and swap the rest.</li>
        <li>Combines matching ingredients into one list and leaves out what you already have.</li>
        <li>Shows one recipe at a time while you cook, with adjustable servings and step timers.</li>
        <li>Puts saved plans on a calendar with notes for thawing and marinating.</li>
      </ul>

      <h2>How it is put together</h2>
      <p>Each recipe is defined once, in one file. The cards, planner, shopping list, search, and counts all read from it, so a corrected recipe is correct everywhere.</p>
      <p>It can run without a server or an account. Plans and settings are then kept in the browser, with a backup file for moving them to another device.</p>

      <h2>Keeping 958 recipes honest</h2>
      <p>Nobody can proofread that many recipes by eye every time something changes. Automated checks confirm that every recipe has ingredients, steps, and nutrition values, that "lean" recipes stay under 500 calories, and that suggested sides point to recipes that exist.</p>
    </CaseStudy>
  );
}
