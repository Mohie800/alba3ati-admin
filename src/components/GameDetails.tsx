import PlayerLink from "@/components/PlayerLink";
import { ACTIONS, OUTCOMES, type GameInfo } from "@/lib/games";
import { roleName } from "@/lib/roles";

const NO_TARGET = ["skip", "damazeenProtect", "hellaDrum", "voteSkip"];
const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB");

/** Players with their roles, then every action and vote of one game */
export default function GameDetails({ game }: { game: GameInfo }) {
  return (
    <div className="grid gap-6 text-sm md:grid-cols-2">
      <div>
        <h3 className="mb-2 font-semibold">Players</h3>
        <ul className="divide-y">
          {game.players.map((p, i) => (
            <li key={i} className="flex items-start justify-between gap-3 py-2">
              <div className="min-w-0">
                <PlayerLink user={p.user} />
                <p className="text-xs text-muted-foreground">
                  <bdi>{roleName(p.roleId)}</bdi>
                  {p.endRoleId && p.endRoleId !== p.roleId && (
                    <>
                      {" → "}
                      <bdi>{roleName(p.endRoleId)}</bdi>
                    </>
                  )}
                  {" · "}
                  {p.status}
                  {p.kills > 0 && ` · ${p.kills} ${p.kills === 1 ? "kill" : "kills"}`}
                  {p.leftMidGame && " · left early"}
                  {p.phone && ` · shared phone ${p.phone}`}
                </p>
              </div>
              <span className={p.outcome === "win" ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}>
                {OUTCOMES[p.outcome] ?? p.outcome}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-muted-foreground">
          Roles dealt by <PlayerLink user={game.dealtBy} className="text-foreground" />
        </p>
      </div>
      <div>
        <h3 className="mb-2 font-semibold">Actions and votes</h3>
        {game.actions.length === 0 ? (
          <p className="text-muted-foreground">No actions recorded</p>
        ) : (
          <ol className="space-y-1.5">
            {game.actions.map((a, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-xs text-muted-foreground tabular-nums">
                  R{a.round} {clock(a.at)}
                </span>
                <PlayerLink user={a.player} />
                <span>{ACTIONS[a.type] ?? a.type}</span>
                {!NO_TARGET.includes(a.type) && <PlayerLink user={a.target} />}
                {a.type === "jenabuCompare" && (
                  <>
                    <span>with</span>
                    <PlayerLink user={a.target2} />
                  </>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
