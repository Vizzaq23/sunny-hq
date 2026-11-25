import {ArrowRight, Compass, FolderPlus, MessageCircle} from 'lucide-react';
import {BentoGrid, BentoGridItem} from './ui/bento-grid';
import './home-bento.css';

export function HomeBento({onImport, onExplore, onPlan}: {onImport: () => void; onExplore: () => void; onPlan: () => void}) {
  const cards = [
    {id: 'plan', title: 'Chart your next adventure', description: 'Bring Luffy a goal. Review the plan with your crew.', action: 'Plan with Luffy', image: 'luffy-captains-den.png', icon: MessageCircle, onClick: onPlan},
    {id: 'project', title: 'Bring a project aboard', description: 'Choose a local folder for your next piece of work.', action: 'Import a project', image: 'project-quarters.png', icon: FolderPlus, onClick: onImport},
    {id: 'island', title: 'Meet your crew', description: 'Explore the island and find each specialist’s station.', action: 'Visit the island', image: 'island-world.png', icon: Compass, onClick: onExplore},
  ];

  return <section className="home-bento" aria-label="Aboard the Sunny shortcuts">
    <BentoGrid className="home-bento-grid">
      {cards.map(card => <BentoGridItem key={card.id}
        className={`home-bento-card home-bento-${card.id}`}
        header={<img className="home-bento-art" src={`assets/${card.image}`} alt=""/>}
        icon={<card.icon className="home-bento-icon" size={20} aria-hidden="true"/>}
        title={<h3>{card.title}</h3>}
        description={<><p>{card.description}</p><button type="button" data-bento-action={card.id} onClick={card.onClick}>{card.action}<ArrowRight size={16} aria-hidden="true"/></button></>}
      />)}
    </BentoGrid>
  </section>;
}
