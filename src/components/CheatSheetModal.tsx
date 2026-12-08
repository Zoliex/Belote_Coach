import React from 'react';
import { X, BookOpen, CheckCircle2, ShieldAlert, Award } from 'lucide-react';
import {
  NON_TRUMP_ORDER,
  NON_TRUMP_POINTS,
  RANK_NAMES,
  RANK_SHORT_FR,
  TRUMP_ORDER,
  TRUMP_POINTS,
} from '../engine/belote';
import { SuitIcon } from './SuitIcon';

interface CheatSheetModalProps {
  open: boolean;
  onClose: () => void;
}

export const CheatSheetModal: React.FC<CheatSheetModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  const trumpDesc = [...TRUMP_ORDER].reverse();
  const nonTrumpDesc = [...NON_TRUMP_ORDER].reverse();

  return (
    <div
      className="fixed inset-0 z-50 bg-[#121613]/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cheatsheet-title"
    >
      <div className="bg-[#FAF6ED] border border-[#D8CCB6] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl text-[#1D1915]">
        <div className="sticky top-0 z-10 bg-[#FAF6ED]/95 backdrop-blur-xs border-b border-[#E3D9C6] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BookOpen className="w-5 h-5 text-[#163F2C]" />
            <h2 id="cheatsheet-title" className="font-display text-xl font-bold">
              Aide-Mémoire Express de la Belote Classique
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border border-[#D8CCB6] bg-[#FFFDF8] hover:bg-[#EFE7D6] text-sm font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            Fermer
          </button>
        </div>

        <div className="p-6 space-y-8">
          {/* 1. Ordre et points des cartes */}
          <section>
            <h3 className="font-display text-lg font-bold mb-2">
              Ordre de force et valeur des 32 cartes
            </h3>
            <p className="text-sm text-[#52483E] mb-4">
              Retenez cette seule bascule : à l'<strong>Atout</strong>, le <strong>Valet (20 pts)</strong> et le <strong>9 (14 pts)</strong> passent devant toutes les autres cartes. Hors atout, l'<strong>As (11 pts)</strong> puis le <strong>10 (10 pts)</strong> dominent.
            </p>

            <div className="grid md:grid-cols-2 gap-4">
              {/* Colonne Atout */}
              <div className="rounded-xl border border-[#C9963B] bg-[#FFFBF0] p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 font-bold text-[#7A5110]">
                    <SuitIcon suit="hearts" size={18} />
                    <span>Couleur d'Atout (62 pts au total)</span>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#F5E6C4] text-[#7A5110]">
                    Le plus fort à gauche
                  </span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                  {trumpDesc.map((rank, i) => (
                    <div
                      key={rank}
                      className={`rounded-lg border p-2 text-center tabular-nums ${
                        i < 2
                          ? 'border-[#B07D2B] bg-[#FBF0D4]'
                          : 'border-[#E6D8B8] bg-[#FFFDF8]'
                      }`}
                    >
                      <div className="text-[10px] text-[#7A5110] font-semibold">n°{i + 1}</div>
                      <div className="text-base font-bold text-[#1D1915]">{RANK_SHORT_FR[rank]}</div>
                      <div className="text-[11px] font-semibold text-[#7A5110]">
                        {TRUMP_POINTS[rank]} pt{TRUMP_POINTS[rank] > 1 ? 's' : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Colonne Hors-Atout */}
              <div className="rounded-xl border border-[#D8CCB6] bg-[#FFFDF8] p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 font-bold text-[#1D1915]">
                    <SuitIcon suit="spades" size={18} />
                    <span>3 Couleurs Normales (30 pts chacune)</span>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#EFE7D6] text-[#52483E]">
                    Attention au 10 (n°2) !
                  </span>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                  {nonTrumpDesc.map((rank, i) => (
                    <div
                      key={rank}
                      className={`rounded-lg border p-2 text-center tabular-nums ${
                        i < 2
                          ? 'border-[#163F2C]/40 bg-[#EFF5F1]'
                          : 'border-[#E6DEC8] bg-[#FFFDF8]'
                      }`}
                    >
                      <div className="text-[10px] text-[#52483E] font-semibold">n°{i + 1}</div>
                      <div className="text-base font-bold text-[#1D1915]">{RANK_SHORT_FR[rank]}</div>
                      <div className="text-[11px] font-semibold text-[#3C352E]">
                        {NON_TRUMP_POINTS[rank]} pt{NON_TRUMP_POINTS[rank] > 1 ? 's' : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 2. Quelle carte ai-je le droit de poser ? */}
          <section>
            <h3 className="font-display text-lg font-bold mb-3">
              Quelle carte ai-je le droit de poser ? (Les 3 questions)
            </h3>
            <div className="grid md:grid-cols-3 gap-4 text-sm">
              <div className="rounded-xl border border-[#D8CCB6] bg-[#FFFDF8] p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#163F2C]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>1. J'ai la couleur demandée</span>
                </div>
                <p className="text-[#4E4439] leading-relaxed">
                  Je <strong>dois fournir cette couleur</strong>. Si c'est une couleur normale, je joue n'importe laquelle (pas obligé de monter). Si c'est de l'<strong>Atout</strong>, je suis <strong>obligé de monter</strong> (jouer plus fort) si je peux !
                </p>
              </div>

              <div className="rounded-xl border border-[#D8CCB6] bg-[#FFFDF8] p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#163F2C]">
                  <Award className="w-4 h-4 shrink-0" />
                  <span>2. Je n'en ai pas, Partenaire maître</span>
                </div>
                <p className="text-[#4E4439] leading-relaxed">
                  Mon partenaire tient actuellement le pli : <strong>je ne suis pas obligé de couper !</strong> J'en profite pour <strong>charger</strong> (lui donner un 10 ou un As d'une autre couleur) ou me défausser d'une petite carte.
                </p>
              </div>

              <div className="rounded-xl border border-[#D8CCB6] bg-[#FFFDF8] p-4 space-y-2">
                <div className="flex items-center gap-2 font-bold text-[#B4232A]">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>3. Je n'en ai pas, Adversaire maître</span>
                </div>
                <p className="text-[#4E4439] leading-relaxed">
                  Si j'ai de l'atout, <strong>je suis obligé de couper</strong>. Si quelqu'un a déjà coupé, je dois <strong>surcouper</strong> (monter à l'atout) si je peux, sinon jouer un atout plus faible. Sans atout, je me défausse.
                </p>
              </div>
            </div>
          </section>

          {/* 3. Le contrat de 82 points et le vocabulaire */}
          <section className="grid md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#D8CCB6] bg-[#FFFDF8] p-4 text-sm space-y-2">
              <h4 className="font-display font-bold text-base">
                Le Contrat : 162 points en jeu (Objectif 82)
              </h4>
              <ul className="space-y-1.5 text-[#4E4439] tabular-nums">
                <li>
                  • <strong>Total d'une manche :</strong> 152 pts de cartes + <strong>10 pts de Dix de Der</strong> (dernier pli) = <strong>162 pts</strong>.
                </li>
                <li>
                  • <strong>Contrat réussi :</strong> l'équipe qui a pris doit faire strictement plus que l'adversaire, soit <strong>82 points minimum</strong> (ou 92 pts s'il y a Belote-Rebelote dans la donne).
                </li>
                <li>
                  • <strong>Belote et Rebelote (+20 pts) :</strong> détenir ensemble le <strong>{RANK_NAMES.K} + la {RANK_NAMES.Q} d'Atout</strong>. Annoncé en les posant, jamais perdu même en cas de chute.
                </li>
                <li>
                  • <strong>Être Dedans (Chute) :</strong> si le preneur fait moins de 82 pts, l'adversaire rafle les <strong>162 points</strong> !
                </li>
                <li>
                  • <strong>Capot :</strong> remporter les 8 plis rapporte <strong>252 points</strong> au lieu de 162.
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-[#D8CCB6] bg-[#FFFDF8] p-4 text-sm space-y-2">
              <h4 className="font-display font-bold text-base">
                Vocabulaire de table à connaître
              </h4>
              <dl className="space-y-1.5 text-[#4E4439]">
                <div>
                  <dt className="inline font-bold text-[#1D1915]">La Retourne : </dt>
                  <dd className="inline">carte retournée au centre après avoir distribué 5 cartes à chacun. Elle propose l'atout au 1er tour.</dd>
                </div>
                <div>
                  <dt className="inline font-bold text-[#1D1915]">Faire tomber les atouts : </dt>
                  <dd className="inline">jouer ses gros atouts dès le début quand on a pris, pour priver les adversaires de leurs coupes.</dd>
                </div>
                <div>
                  <dt className="inline font-bold text-[#1D1915]">Charger : </dt>
                  <dd className="inline">jeter un 10 ou un As sur un pli que notre partenaire est certain de remporter.</dd>
                </div>
                <div>
                  <dt className="inline font-bold text-[#1D1915]">Pisser (Sous-couper / Défausser) : </dt>
                  <dd className="inline">fournir un petit atout forcé sous un atout plus fort, ou jeter une carte sans valeur.</dd>
                </div>
              </dl>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
