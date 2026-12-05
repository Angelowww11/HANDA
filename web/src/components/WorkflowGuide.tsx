const steps = [
  {
    name: 'Inquiry and venue',
    working:
      'Create an event. Confirm the brief, guest count, exact color notes, budget, branch and venue dimensions. Mark restricted areas in the room.',
    planned:
      'Account registration, contact verification, password recovery, a shared booking calendar and live availability require a server.',
  },
  {
    name: 'Customer design and catalog',
    working:
      'Describe a design request in English or Filipino. Search approved catalog records and material guides. Preview a chosen item and add it to the measured layout. The owner reviews the venue and scope.',
    planned:
      'AI brief drafting, image tagging, reviewed image tags, vector retrieval over consented past events and optional concept image generation require connected providers. Catalog editing and live supplier stock need owner administration.',
  },
  {
    name: 'Review and documents',
    working:
      'Save the measured plan. Review item quantities, materials and exclusions. Approve, accept, decline or request a revision. Download versioned design and pricing details. Confirm the same agreement in both roles.',
    planned:
      'Verified identities, electronic signatures, tamper-evident timestamps, private document storage and automatic document delivery require a signing service.',
  },
  {
    name: 'Deposits and billing',
    working:
      'Record a sample deposit after accepting the quotation. Enter a receipt reference. The owner verifies the entry, checks the balance and records a separate sample date hold.',
    planned:
      'Official receipts, proof uploads, bank confirmation, payment collection and refunds require payment and private-file services.',
  },
  {
    name: 'Change control and completion',
    working:
      'Request an addition or reduction. A late request needs an owner exception. Review the item price, quantity, payment terms and accepted total. Keep the signed baseline. Record evidence, reviewed differences and verified costs at completion.',
    planned:
      'Staff dispatch, supplier reservations, shared evidence uploads and delivery notifications require integrations. An observed difference never adds a charge.',
  },
  {
    name: 'Reports and owner guidance',
    working:
      'Filter inquiries, completed sales, cash, costs and delivery records. Review Apriori patterns, recurring causes and cost scenarios. Offer a priced setup for customer review. Publish approved options for customers. Track previews, adoption and later differences.',
    planned:
      'Shared reporting, live SQL aggregation, a shared expense ledger and automated guidance jobs require a connected database.',
  },
  {
    name: 'Access and recovery',
    working:
      'Switch between customer and owner demonstrations. Changes stay in this browser. The public sample contains fictional records.',
    planned:
      'Production roles, customer event isolation, row-level security, consent records, expiring signed links, upload validation, secret storage, audit retention, backups and restore testing require server controls.',
  },
];
export function WorkflowGuide() {
  return (
    <div className="workflow-guide">
      <p>Open a stage to see what you can try and which functions need a connected service.</p>
      {steps.map((s) => (
        <details key={s.name}>
          <summary>{s.name}</summary>
          <h3>Try in this prototype</h3>
          <p>{s.working}</p>
          <h3>Planned integration</h3>
          <p>{s.planned}</p>
        </details>
      ))}
    </div>
  );
}
