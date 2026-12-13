"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PlayerDrawsCard from "@/components/PlayerDrawsCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import api from "@/lib/api";

interface FrameOption {
  itemId: string;
  type: string;
  name: string;
  rarity: string;
  frameType: string;
  frameData: Record<string, any>;
}

interface Player {
  _id: string;
  name: string;
  email: string | null;
  deviceId: string | null;
  createdAt: string;
  frame: string | null;
  coins: number;
  referralCode?: string;
  referralStatus?: "pending" | "rewarded" | null;
  stats: {
    gamesPlayed: number;
    gamesWon: number;
    gamesLost: number;
    gamesDraw: number;
    totalKills: number;
    totalNightsSurvived: number;
    currentWinStreak: number;
    bestWinStreak: number;
  };
}

interface Game {
  _id: string;
  roomId: string;
  status: string;
  roundNumber: number;
  createdAt: string;
  players: { player: string; roleId: string; status: string }[];
}

interface PlayerFriend {
  friendshipId: string;
  _id: string;
  name: string;
  frame: string | null;
  stats: { gamesWon: number; gamesPlayed: number };
  since: string;
}

export default function PlayerDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [player, setPlayer] = useState<Player | null>(null);
  const [games, setGames] = useState<Game[]>([]);
  const [deviceBanned, setDeviceBanned] = useState(false);
  const [referral, setReferral] = useState<{
    referrer: { _id: string; name: string; referralCode?: string } | null;
    referred: {
      _id: string;
      name: string;
      createdAt: string;
      referralStatus: "pending" | "rewarded";
    }[];
  } | null>(null);
  const [showBanDialog, setShowBanDialog] = useState(false);
  const [banReason, setBanReason] = useState("");
  const [banExpiresAt, setBanExpiresAt] = useState("");
  const [banLoading, setBanLoading] = useState(false);
  const [showUnbanDialog, setShowUnbanDialog] = useState(false);

  // Notification state
  const [showNotifyDialog, setShowNotifyDialog] = useState(false);
  const [notifyTitle, setNotifyTitle] = useState("");
  const [notifyBody, setNotifyBody] = useState("");
  const [notifySending, setNotifySending] = useState(false);
  const [notifySent, setNotifySent] = useState(false);

  // Frame state
  const [frameLoading, setFrameLoading] = useState(false);
  const [frameSaved, setFrameSaved] = useState(false);
  const [frameOptions, setFrameOptions] = useState<FrameOption[]>([]);

  // Email state
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailSaved, setEmailSaved] = useState(false);

  // Friends state
  const [friends, setFriends] = useState<PlayerFriend[]>([]);
  const [removingFriend, setRemovingFriend] = useState<PlayerFriend | null>(
    null,
  );
  const [removeLoading, setRemoveLoading] = useState(false);

  // Coin state
  const [coinBalance, setCoinBalance] = useState<number>(0);
  const [coinTransactions, setCoinTransactions] = useState<any[]>([]);
  const [showAdjustDialog, setShowAdjustDialog] = useState(false);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [adjustLoading, setAdjustLoading] = useState(false);

  // Name history state
  const [nameHistory, setNameHistory] = useState<
    { _id: string; oldName: string; newName: string; changedAt: string }[]
  >([]);

  // Delete state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    async function fetch() {
      const [playerRes, friendsRes, coinsRes, shopRes, nameHistoryRes] =
        await Promise.allSettled([
          api.get(`/admin/players/${id}`),
          api.get(`/admin/players/${id}/friends`),
          api.get(`/admin/players/${id}/coins`),
          api.get("/admin/shop-items"),
          api.get(`/admin/players/${id}/name-history`),
        ]);

      if (playerRes.status === "fulfilled") {
        setPlayer(playerRes.value.data.data.player);
        setGames(playerRes.value.data.data.games);
        setDeviceBanned(playerRes.value.data.data.deviceBanned);
        setReferral(playerRes.value.data.data.referral ?? null);
      }
      if (friendsRes.status === "fulfilled") {
        setFriends(friendsRes.value.data.data.friends);
      }
      if (coinsRes.status === "fulfilled") {
        setCoinBalance(coinsRes.value.data.data.coins);
        setCoinTransactions(coinsRes.value.data.data.transactions);
      }
      if (shopRes.status === "fulfilled") {
        setFrameOptions(
          (shopRes.value.data.data.items as FrameOption[]).filter(
            (item) => item.type === "frame",
          ),
        );
      }
      if (nameHistoryRes.status === "fulfilled") {
        setNameHistory(nameHistoryRes.value.data.data.logs);
      }
    }
    fetch();
  }, [id]);

  const handleBan = async () => {
    if (!player?.deviceId) return;
    setBanLoading(true);
    try {
      await api.post("/admin/bans", {
        deviceId: player.deviceId,
        reason: banReason.trim(),
        ...(banExpiresAt && {
          expiresAt: new Date(banExpiresAt).toISOString(),
        }),
      });
      setDeviceBanned(true);
      setShowBanDialog(false);
      setBanReason("");
      setBanExpiresAt("");
    } catch {
      /* handled by interceptor */
    } finally {
      setBanLoading(false);
    }
  };

  const handleUnban = async () => {
    if (!player?.deviceId) return;
    try {
      await api.delete(`/admin/bans/${player.deviceId}`);
      setDeviceBanned(false);
      setShowUnbanDialog(false);
    } catch {
      /* handled by interceptor */
    }
  };

  const handleSendNotification = async () => {
    if (!notifyTitle.trim() || !notifyBody.trim() || !player) return;
    setNotifySending(true);
    try {
      await api.post("/admin/notifications/send", {
        title: notifyTitle.trim(),
        body: notifyBody.trim(),
        userIds: [player._id],
      });
      setShowNotifyDialog(false);
      setNotifyTitle("");
      setNotifyBody("");
      setNotifySent(true);
      setTimeout(() => setNotifySent(false), 3000);
    } catch {
      /* handled by interceptor */
    } finally {
      setNotifySending(false);
    }
  };

  const handleAssignFrame = async (frameId: string | null) => {
    if (!player) return;
    setFrameLoading(true);
    try {
      await api.patch(`/admin/players/${player._id}/frame`, { frame: frameId });
      setPlayer((prev) => (prev ? { ...prev, frame: frameId } : prev));
      setFrameSaved(true);
      setTimeout(() => setFrameSaved(false), 2500);
    } catch {
      /* handled by interceptor */
    } finally {
      setFrameLoading(false);
    }
  };

  const handleUpdateEmail = async () => {
    if (!player) return;
    setEmailLoading(true);
    try {
      const res = await api.patch(`/admin/players/${player._id}/email`, {
        email: emailInput.trim(),
      });
      const newEmail = res.data.data.email as string | null;
      setPlayer((prev) => (prev ? { ...prev, email: newEmail } : prev));
      setShowEmailDialog(false);
      setEmailSaved(true);
      setTimeout(() => setEmailSaved(false), 2500);
    } catch {
      /* handled by interceptor */
    } finally {
      setEmailLoading(false);
    }
  };

  const statusColor = (s: string) => {
    if (s === "playing") return "default";
    if (s === "ended") return "secondary";
    return "outline";
  };

  const handleRemoveFriend = async () => {
    if (!removingFriend) return;
    setRemoveLoading(true);
    try {
      await api.delete(`/admin/friendships/${removingFriend.friendshipId}`);
      setFriends((prev) =>
        prev.filter((f) => f.friendshipId !== removingFriend.friendshipId),
      );
      setRemovingFriend(null);
    } catch {
      /* handled by interceptor */
    } finally {
      setRemoveLoading(false);
    }
  };

  const handleAdjustCoins = async () => {
    const amount = parseInt(adjustAmount);
    if (!amount || amount === 0) return;
    setAdjustLoading(true);
    try {
      const res = await api.post(`/admin/players/${id}/adjust-coins`, {
        amount,
        reason: adjustReason.trim(),
      });
      setCoinBalance(res.data.data.newBalance);
      // Refresh transactions
      const coinsRes = await api.get(`/admin/players/${id}/coins`);
      setCoinTransactions(coinsRes.data.data.transactions);
      setShowAdjustDialog(false);
      setAdjustAmount("");
      setAdjustReason("");
    } catch {
      /* handled by interceptor */
    } finally {
      setAdjustLoading(false);
    }
  };

  const handleDeletePlayer = async () => {
    if (!player) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/admin/players/${player._id}`);
      router.push("/players");
    } catch {
      /* handled by interceptor */
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <>
      <PageHeader
        title={player?.name || "Player"}
        backHref="/players"
        backLabel="Back to Players"
        actions={
          player && deviceBanned ? (
            <Badge variant="destructive">Device Banned</Badge>
          ) : null
        }
      />
      {!player ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <>
          <Card className="mb-6">
            <CardContent className="pt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-0.5">
                    Joined
                  </p>
                  <p>{new Date(player.createdAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-0.5">
                    Games Played
                  </p>
                  <p className="font-semibold tabular-nums">
                    {player.stats?.gamesPlayed ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-0.5">
                    Device ID
                  </p>
                  {player.deviceId ? (
                    <code className="bg-muted px-1.5 py-0.5 rounded text-xs">
                      {player.deviceId}
                    </code>
                  ) : (
                    <span className="text-muted-foreground italic text-sm">None</span>
                  )}
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-0.5">
                    Email
                  </p>
                  {player.email ? (
                    <p className="break-all">{player.email}</p>
                  ) : (
                    <span className="text-muted-foreground italic text-sm">None</span>
                  )}
                </div>
              </div>
              <div className="pt-1 flex items-center gap-2 flex-wrap">
                {player.deviceId && (
                  deviceBanned ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowUnbanDialog(true)}
                    >
                      Unban Device
                    </Button>
                  ) : (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setShowBanDialog(true)}
                    >
                      Ban Device
                    </Button>
                  )
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEmailInput(player.email ?? "");
                    setShowEmailDialog(true);
                  }}
                >
                  Edit Email
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowNotifyDialog(true)}
                >
                  Send Notification
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => setShowDeleteDialog(true)}
                >
                  Delete Player
                </Button>
                {emailSaved && (
                  <span className="text-sm text-green-500 font-medium">
                    Email saved!
                  </span>
                )}
                {notifySent && (
                  <span className="text-sm text-green-500 font-medium">
                    Sent!
                  </span>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Referrals */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Referrals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-0.5">
                    Their code
                  </p>
                  {player.referralCode ? (
                    <code className="bg-muted px-1.5 py-0.5 rounded font-semibold">
                      {player.referralCode}
                    </code>
                  ) : (
                    <span className="text-muted-foreground">Not generated yet</span>
                  )}
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-0.5">
                    Invited by
                  </p>
                  {referral?.referrer ? (
                    <span className="inline-flex items-center gap-2">
                      <Link
                        href={`/players/${referral.referrer._id}`}
                        className="text-primary hover:underline"
                      >
                        {referral.referrer.name}
                      </Link>
                      <Badge variant="outline">
                        {player.referralStatus === "rewarded"
                          ? "Rewarded"
                          : "Waiting for first game"}
                      </Badge>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">No</span>
                  )}
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-0.5">
                    Friends invited
                  </p>
                  <p className="font-semibold tabular-nums">
                    {referral?.referred.filter((r) => r.referralStatus === "rewarded").length ?? 0}{" "}
                    <span className="font-normal text-muted-foreground">
                      rewarded ·{" "}
                      {referral?.referred.filter((r) => r.referralStatus === "pending").length ?? 0}{" "}
                      pending
                    </span>
                  </p>
                </div>
              </div>
              {(referral?.referred.length ?? 0) > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {referral!.referred.map((r) => (
                    <Link key={r._id} href={`/players/${r._id}`}>
                      <Badge
                        variant={r.referralStatus === "rewarded" ? "secondary" : "outline"}
                        className="hover:bg-accent"
                      >
                        {r.name}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Player Stats */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Player Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold">
                    {player.stats?.gamesPlayed ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Games Played
                  </p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold text-green-500">
                    {player.stats?.gamesWon ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Wins
                  </p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold text-red-500">
                    {player.stats?.gamesLost ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Losses
                  </p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold text-yellow-500">
                    {player.stats?.gamesDraw ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Draws
                  </p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold">
                    {player.stats?.gamesPlayed
                      ? (
                          (player.stats.gamesWon /
                            player.stats.gamesPlayed) *
                          100
                        ).toFixed(1)
                      : "0.0"}
                    %
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Win Rate
                  </p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold">
                    {player.stats?.totalKills ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Total Kills
                  </p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold">
                    {player.stats?.currentWinStreak ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Current Streak
                  </p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <p className="text-2xl font-bold">
                    {player.stats?.bestWinStreak ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Best Streak
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border p-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    Nights Survived
                  </span>
                  <span className="font-semibold">
                    {player.stats?.totalNightsSurvived ?? 0}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Frame assignment */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Avatar Frame</CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Selecting a frame grants it to the player and equips it.
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleAssignFrame(null)}
                  disabled={frameLoading}
                  className={`px-3 py-1.5 rounded-md text-sm border transition-colors ${
                    player.frame === null
                      ? "bg-primary text-primary-foreground border-primary"
                      : "border-border hover:bg-accent"
                  }`}
                >
                  None
                </button>
                {frameOptions.map((f) => (
                  <button
                    key={f.itemId}
                    onClick={() => handleAssignFrame(f.itemId)}
                    disabled={frameLoading}
                    className={`px-3 py-1.5 rounded-md text-sm border transition-colors flex items-center gap-1.5 ${
                      player.frame === f.itemId
                        ? "bg-primary text-primary-foreground border-primary"
                        : "border-border hover:bg-accent"
                    }`}
                  >
                    {f.frameType === "color" && f.frameData?.color && (
                      <span
                        className="w-3 h-3 rounded-full inline-block"
                        style={{ backgroundColor: f.frameData.color }}
                      />
                    )}
                    {f.frameType === "gradient" &&
                      f.frameData?.colors?.length >= 2 && (
                        <span
                          className="w-3 h-3 rounded-full inline-block"
                          style={{
                            background: `linear-gradient(135deg, ${f.frameData.colors[0]}, ${f.frameData.colors[1]})`,
                          }}
                        />
                      )}
                    {f.name}
                    <span className="text-xs opacity-50">({f.rarity})</span>
                  </button>
                ))}
              </div>
              {frameSaved && (
                <p className="text-sm text-green-500 font-medium mt-2">
                  Frame saved!
                </p>
              )}
            </CardContent>
          </Card>

          {/* Coin Balance */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">Coin Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 mb-4">
                <span className="text-3xl font-bold">{coinBalance}</span>
                <span className="text-muted-foreground">coins</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAdjustDialog(true)}
                >
                  Adjust Coins
                </Button>
              </div>
              {coinTransactions.length > 0 && (
                <>
                  <h4 className="text-sm font-medium mb-2">
                    Recent Transactions
                  </h4>
                  <div className="border rounded-lg overflow-x-auto">
                    <Table className="min-w-[400px]">
                      <TableHeader>
                        <TableRow>
                          <TableHead>Type</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Balance</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {coinTransactions.map((tx: any) => (
                          <TableRow key={tx._id}>
                            <TableCell>
                              <Badge
                                variant={
                                  tx.type === "admin_adjust"
                                    ? "destructive"
                                    : tx.type.startsWith("game")
                                      ? "default"
                                      : tx.type === "shop_purchase"
                                        ? "secondary"
                                        : "outline"
                                }
                              >
                                {tx.type.replace(/_/g, " ")}
                              </Badge>
                            </TableCell>
                            <TableCell
                              className={
                                (tx.meta?.cards
                                  ? Object.values(tx.meta.cards as Record<string, number>)[0] >= 0
                                  : tx.amount >= 0)
                                  ? "text-green-500 font-medium"
                                  : "text-red-500 font-medium"
                              }
                            >
                              {tx.meta?.cards
                                ? Object.entries(tx.meta.cards as Record<string, number>)
                                    .map(([k, n]) => `${n > 0 ? "+" : ""}${n} ${k === "beginner" ? "كرت بداية" : "كرت دائم"}`)
                                    .join(", ")
                                : tx.amount >= 0
                                  ? `+${tx.amount}`
                                  : tx.amount}
                            </TableCell>
                            <TableCell>{tx.balance}</TableCell>
                            <TableCell>
                              {new Date(tx.createdAt).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <PlayerDrawsCard playerId={String(id)} />

          {/* Friends */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">
                Friends ({friends.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {friends.length === 0 ? (
                <p className="text-center py-6 text-muted-foreground">
                  No friends
                </p>
              ) : (
                <div className="border rounded-lg overflow-x-auto">
                  <Table className="min-w-[400px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Frame</TableHead>
                        <TableHead>Games Won</TableHead>
                        <TableHead>Since</TableHead>
                        <TableHead className="w-[80px]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {friends.map((f) => (
                        <TableRow key={f.friendshipId}>
                          <TableCell>
                            <Link
                              href={`/players/${f._id}`}
                              className="hover:underline text-primary"
                            >
                              {f.name}
                            </Link>
                          </TableCell>
                          <TableCell>
                            {f.frame ? (
                              <Badge variant="outline">{f.frame}</Badge>
                            ) : (
                              <span className="text-muted-foreground">
                                —
                              </span>
                            )}
                          </TableCell>
                          <TableCell>{f.stats?.gamesWon ?? 0}</TableCell>
                          <TableCell>
                            {f.since
                              ? new Date(f.since).toLocaleDateString()
                              : "—"}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setRemovingFriend(f)}
                            >
                              Remove
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Name Change Log */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-base">
                Name Change Log ({nameHistory.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {nameHistory.length === 0 ? (
                <p className="text-center py-6 text-muted-foreground">
                  No name changes recorded
                </p>
              ) : (
                <div className="border rounded-lg overflow-x-auto">
                  <Table className="min-w-[400px]">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Old Name</TableHead>
                        <TableHead>New Name</TableHead>
                        <TableHead>Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {nameHistory.map((entry) => (
                        <TableRow key={entry._id}>
                          <TableCell className="text-muted-foreground">
                            {entry.oldName}
                          </TableCell>
                          <TableCell className="font-medium">
                            {entry.newName}
                          </TableCell>
                          <TableCell>
                            {new Date(entry.changedAt).toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          <h2 className="text-lg font-semibold mb-4">Game History</h2>
          <div className="border rounded-lg overflow-x-auto">
            <Table className="min-w-[400px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Room ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Rounds</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {games.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No games found
                    </TableCell>
                  </TableRow>
                ) : (
                  games.map((g) => (
                    <TableRow key={g._id}>
                      <TableCell>
                        <Link
                          href={`/games/${g._id}`}
                          className="hover:underline text-primary"
                        >
                          {g.roomId}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusColor(g.status)}>
                          {g.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{g.roundNumber}</TableCell>
                      <TableCell>
                        {new Date(g.createdAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Dialog open={showBanDialog} onOpenChange={setShowBanDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ban Device</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              This will ban the device{" "}
              <code className="bg-muted px-1 rounded">{player?.deviceId}</code>{" "}
              from using the app.
            </p>
            <div>
              <label className="text-sm font-medium mb-1 block">Reason</label>
              <Textarea
                placeholder="Reason for banning"
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">
                Expires At (optional)
              </label>
              <Input
                type="datetime-local"
                value={banExpiresAt}
                onChange={(e) => setBanExpiresAt(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Leave empty for a permanent ban
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBanDialog(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleBan}
              disabled={banLoading || !banReason.trim()}
            >
              {banLoading ? "Banning..." : "Confirm Ban"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showUnbanDialog} onOpenChange={setShowUnbanDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Unban</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to unban the device{" "}
            <code className="bg-muted px-1 rounded">{player?.deviceId}</code>?
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowUnbanDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleUnban}>Confirm Unban</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showNotifyDialog} onOpenChange={setShowNotifyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Send Notification to {player?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium mb-1 block">Title</label>
              <Input
                placeholder="Notification title"
                value={notifyTitle}
                onChange={(e) => setNotifyTitle(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Body</label>
              <Textarea
                placeholder="Notification body"
                value={notifyBody}
                onChange={(e) => setNotifyBody(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowNotifyDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendNotification}
              disabled={
                notifySending || !notifyTitle.trim() || !notifyBody.trim()
              }
            >
              {notifySending ? "Sending..." : "Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!removingFriend}
        onOpenChange={(open) => !open && setRemovingFriend(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Friendship</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to remove the friendship between{" "}
            <strong>{player?.name}</strong> and{" "}
            <strong>{removingFriend?.name}</strong>? This cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRemovingFriend(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRemoveFriend}
              disabled={removeLoading}
            >
              {removeLoading ? "Removing..." : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showAdjustDialog} onOpenChange={setShowAdjustDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adjust Coins for {player?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium mb-1 block">
                Amount (positive to add, negative to deduct)
              </label>
              <Input
                type="number"
                placeholder="e.g. 50 or -20"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Reason</label>
              <Textarea
                placeholder="Reason for adjustment"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowAdjustDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAdjustCoins}
              disabled={
                adjustLoading || !adjustAmount || parseInt(adjustAmount) === 0
              }
            >
              {adjustLoading ? "Adjusting..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Email for {player?.name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-sm font-medium mb-1 block">Email</label>
              <Input
                type="email"
                placeholder="player@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Leave empty to remove the linked email.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEmailDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateEmail} disabled={emailLoading}>
              {emailLoading ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Player</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to permanently delete{" "}
            <strong>{player?.name}</strong>? This will remove the player
            account, all friendships, and coin transactions. This action cannot
            be undone.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowDeleteDialog(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeletePlayer}
              disabled={deleteLoading}
            >
              {deleteLoading ? "Deleting..." : "Delete Player"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
