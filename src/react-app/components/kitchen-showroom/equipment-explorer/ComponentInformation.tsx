import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { getEquipmentEnquiryMessage, getWhatsAppUrl } from '../../../utils/whatsapp';
import { trackEvent } from '../../../lib/analytics';
import WhatsAppIcon from '../../WhatsAppIcon';
import { getEquipmentSolution } from '../equipment-solutions';
import type { ExplorerModel } from './explorer-config';

interface ComponentInformationProps {
  config: ExplorerModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}

export default function ComponentInformation({ config, selectedId, onSelect }: ComponentInformationProps) {
  const selected = config.components.find((component) => component.id === selectedId) ?? null;
  const solution = getEquipmentSolution(config.id);
  const enquiry = getWhatsAppUrl(getEquipmentEnquiryMessage(solution.category, solution.brand));

  return (
    <aside className="eqx-info" aria-label={`${config.name} components`}>
      <div className="eqx-info-scroll">
        <p className="eqx-honesty">Illustrative model · external components only</p>
        <p className="eqx-info-label">Components</p>
        <ul className="eqx-parts">
          {config.components.map((component) => (
            <li key={component.id}>
              <button
                type="button"
                className="eqx-part"
                aria-pressed={selectedId === component.id}
                onClick={() => onSelect(selectedId === component.id ? null : component.id)}
              >
                {component.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="eqx-detail" aria-live="polite">
          {selected ? (
            <>
              <h3 className="eqx-detail-name">{selected.label}</h3>
              <p className="eqx-detail-text">{selected.description}</p>
              <button type="button" className="eqx-clear" onClick={() => onSelect(null)}>
                Clear selection
              </button>
            </>
          ) : (
            <p className="eqx-hint">Select a part on the model or in the list.</p>
          )}
        </div>

        <div className="eqx-solution">
          <p className="eqx-solution-label">Related Aadi solutions</p>
          {solution.brand && <p className="eqx-solution-brand">{solution.brand}</p>}
          <p className="eqx-solution-text">{solution.summary}</p>
          <div className="eqx-solution-actions">
            <Link
              to={solution.href}
              className="eqx-solution-link"
              onClick={() =>
                trackEvent('catalogue_link_clicked', {
                  equipment_category: solution.category,
                  destination: solution.href,
                  source: 'equipment_explorer',
                })
              }
            >
              {solution.linkLabel}
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <a
              href={enquiry}
              target="_blank"
              rel="noopener noreferrer"
              className="eqx-solution-wa"
              onClick={() =>
                trackEvent('whatsapp_enquiry_clicked', {
                  equipment_category: solution.category,
                  source: 'equipment_explorer',
                })
              }
            >
              <WhatsAppIcon size={14} />
              Enquire
            </a>
          </div>
        </div>
      </div>

      <div className="eqx-info-foot">
        <p className="eqx-note">{config.note}</p>
      </div>
    </aside>
  );
}
