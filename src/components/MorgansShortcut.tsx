import {Newspaper} from 'lucide-react';
import type {Snapshot} from '../shared';

export function MorgansShortcut({news, onOpen}:{news:Snapshot['news'];onOpen:()=>void}){
  if (!news) return null;
  const unread = news.items.filter(item => item.status === 'unread').length;
  return <button type="button" className="small-button morgans-shortcut" onClick={onOpen}>
    <Newspaper size={16} aria-hidden="true"/>{unread ? `${unread} new from Morgans` : 'Morgans · No unread stories'}
  </button>;
}
