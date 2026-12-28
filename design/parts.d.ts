import type * as React from 'react';
type El = React.ReactElement;
type Style = { style?: React.CSSProperties };
export type MinimarketGood = 'apel' | 'susu' | 'biskuit' | 'tisu' | 'sampo' | 'deterjen' | 'minyak' | 'beras';
export type HypermarketGood = 'kauskaki' | 'buku' | 'kaus' | 'bola' | 'payung' | 'tas' | 'kipas' | 'penanak';
export type BranchGood = 'jaket' | 'syal' | 'batik' | 'bakpia' | 'gelang' | 'kain' | 'bajaj' | 'kunci' | 'kotak';
export type City = 'bandung' | 'yogya' | 'bali' | 'jakarta';
export type Percent = 10 | 25 | 50;
export type Payment = 100 | 150 | 200 | 250 | 300 | 350 | 400 | 450 | 500;
export type Deal = 'half' | 'free';
export type GoodsKind = 'telur' | 'mi' | 'kecap' | 'sabun' | 'pisang' | 'tomat' | 'wortel' | 'jagung' | 'cabai' | 'ikan' | 'kelapa' | Bread | MinimarketGood | HypermarketGood | BranchGood;
export type Bread = 'sus' | 'donat' | 'cokelat' | 'tawar' | 'bolu';
export type Look = 'ibu' | 'kid' | 'bapak' | 'ojek' | 'koki' | 'tante' | 'kakek' | 'adik' | 'pos' | 'guru' | 'kribo' | 'mempelai' | 'pengantin' | 'satpam' | 'dino' | 'lari' | 'koper' | 'pantai' | 'kupon' | 'kembar' | 'gamer' | 'kuat' | 'piyama' | 'syal' | 'dalang' | 'selancar' | 'konten' | 'cilik' | 'ayu' | 'bagus';
export type CashValue = 1 | 2 | 5 | 10 | 20 | 50 | 100;
export type PadKey = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'del' | 'ok';
export interface ButtonProps { children: React.ReactNode; onClick?: () => void }
export declare function Button(props: ButtonProps): El;
export interface PauseButtonProps { label?: string; onClick?: () => void }
export declare function PauseButton(props: PauseButtonProps): El;
export interface NumberPadProps extends Style { canCheck?: boolean; onKey?: (key: PadKey) => void }
export declare function NumberPad(props: NumberPadProps): El;
export interface PriceTagProps { price?: number | null; small?: boolean; pop?: boolean }
export declare function PriceTag(props: PriceTagProps): El;
export interface CounterItemProps { kind: GoodsKind; price?: number | null; small?: boolean; pop?: boolean; width?: number; artWidth?: number; onClick?: () => void }
export declare function CounterItem(props: CounterItemProps): El;
export interface ReceiptProps { prices?: Array<number | null>; sum?: { a: number | null; b: number | null; op: '×' | '+' | ':' | '%' | '−' }; label?: string; pieces?: number | null; part?: { at: number; of: number }; boxes?: { full: number; of: number }; change?: { paid: number; total: number }; typed?: string; state?: 'typing' | 'wrong' | 'right' }
export declare function Receipt(props: ReceiptProps): El;
export interface PaidAmountProps { amount: number; pop?: boolean }
export declare function PaidAmount(props: PaidAmountProps): El;
export interface SpeechBubbleProps extends Style { speaker?: 'customer' | 'nenek' | 'bimo' | 'tala' | 'ayu'; tail?: 'left' | 'right'; children: React.ReactNode }
export declare function SpeechBubble(props: SpeechBubbleProps): El;
export interface AnswerBlocksProps { prices: number[]; compact?: boolean; children?: React.ReactNode }
export declare function AnswerBlocks(props: AnswerBlocksProps): El;
export interface PatienceBarProps { value: number; small?: boolean }
export declare function PatienceBar(props: PatienceBarProps): El;
export interface StageSignProps { children: React.ReactNode }
export declare function StageSign(props: StageSignProps): El;
export interface StatusPillProps { icon: 'bag' | 'clock'; label: string; children: React.ReactNode }
export declare function StatusPill(props: StatusPillProps): El;
export interface DialogProps { title: string; action: string; onAction?: () => void }
export declare function Dialog(props: DialogProps): El;
export interface TapHandProps extends Style {}
export declare function TapHand(props: TapHandProps): El;
export interface CustomerProps extends Style { look?: Look; note?: 10 | 20 | 50 | Payment; mood?: 'calm' | 'happy' | 'sad'; hands?: 'none' | 'rest' | 'pay' | 'take' | 'wave'; layer?: 'body' | 'arms'; width?: number }
export declare function Customer(props: CustomerProps): El;
export interface NenekProps extends Style { width?: number; mood?: 'calm' | 'cheer' | 'tired' | 'give' }
export declare function Nenek(props: NenekProps): El;
export interface OyenProps extends Style { width?: number }
export declare function Oyen(props: OyenProps): El;
export type Player = 'bimo' | 'tala';
export interface CousinProps extends Style { who?: Player; mood?: 'calm' | 'happy' | 'think' | 'determined'; pose?: 'none' | 'rest' | 'wave' | 'cheer' | 'own' | 'map'; layer?: 'body' | 'arms'; apron?: boolean; width?: number }
export declare function Cousin(props: CousinProps): El;
export interface AvatarProps extends Style { who?: Player; size?: number }
export declare function Avatar(props: AvatarProps): El;
export interface GoodsProps { kind: GoodsKind; width?: number; label?: string }
export declare function Goods(props: GoodsProps): El;
export interface BagProps extends Style { width?: number }
export declare function Bag(props: BagProps): El;
export interface MoneyProps extends Style { kind?: 'note' | 'pile'; take?: boolean }
export declare function Money(props: MoneyProps): El;
export interface ShiftScreenProps {
  width?: number; height?: number; stage?: string; served?: number; target?: number; clock?: string;
  items: Array<{ kind: GoodsKind; price: number; known?: boolean }>;
  step?: 'ask' | 'give' | 'pay' | 'done'; miss?: 0 | 1 | 2 | 3; typed?: string; say?: string; patience?: number; guide?: boolean; timer?: boolean;
  people?: Look[]; dialog?: DialogProps;
  onPause?: () => void; onItem?: (index: number) => void; onKey?: (key: PadKey) => void; onTake?: () => void;
}
export declare function ShiftScreen(props: ShiftScreenProps): El;
type Screen = { width?: number; height?: number };
type Tap = () => void;
export type Stage = '1-1' | '1-2' | '1-3' | '1-4' | '2-1' | '2-2' | '2-3' | '2-4' | '3-1' | '3-2' | '3-3' | '3-4' | '4-1' | '4-2' | '4-3' | '4-4' | '5-1' | '5-2' | '5-3' | '5-4' | '6-1' | '6-2' | '6-3' | '6-4';
export type World = 1 | 2 | 3 | 4 | 5 | 6;
export interface Settings { sound: boolean; music: boolean; language: 'id' | 'en'; noTimer: boolean }
export interface LogoProps { width?: number }
export declare function Logo(props: LogoProps): El;
export interface StarProps { kind?: 'earned' | 'empty' | 'gold'; size?: number }
export declare function Star(props: StarProps): El;
export interface MapStageProps { stage?: Stage; stars?: 0 | 1 | 2 | 3; gold?: boolean; state?: 'played' | 'next' | 'locked'; onClick?: Tap }
export declare function MapStage(props: MapStageProps): El;
export interface SavingsJarProps { world?: World; stars?: number; width?: number }
export declare function SavingsJar(props: SavingsJarProps): El;
export interface BadgeProps { world?: World; width?: number }
export declare function Badge(props: BadgeProps): El;
export interface QuietButtonProps { icon?: 'settings' | 'back' | 'close' | 'map' | 'again'; label?: string; children?: React.ReactNode; onClick?: Tap }
export declare function QuietButton(props: QuietButtonProps): El;
export interface SwitchProps { on?: boolean }
export declare function Switch(props: SwitchProps): El;
export interface SettingRowProps { icon: 'sound' | 'music' | 'language' | 'no-timer'; on?: boolean; note?: string; children: React.ReactNode; onToggle?: Tap }
export declare function SettingRow(props: SettingRowProps): El;
export interface LanguageChoiceProps { value?: 'id' | 'en'; onChange?: (language: 'id' | 'en') => void }
export declare function LanguageChoice(props: LanguageChoiceProps): El;
export interface ShopSceneProps extends Screen { counter?: number; closing?: boolean; lampX?: number }
export declare function ShopScene(props: ShopSceneProps): El;
export interface TitleScreenProps extends Screen { onPlay?: Tap; onSettings?: Tap }
export declare function TitleScreen(props: TitleScreenProps): El;
export interface MapScreenProps extends Screen { stages?: Array<{ stage: Stage; stars: 0 | 1 | 2 | 3; gold: boolean; state: 'played' | 'next' | 'locked' }>; badge?: boolean; player?: Player; onPlayer?: Tap; onStage?: (stage: Stage) => void; onMarket?: Tap; onSettings?: Tap; onBack?: Tap }
export declare function MapScreen(props: MapScreenProps): El;
export interface StageCardProps { stage?: Stage; stars?: 0 | 1 | 2 | 3; gold?: boolean; onStart?: Tap; onClose?: Tap }
export declare function StageCard(props: StageCardProps): El;
export interface ResultScreenProps extends Screen { stage?: Stage; stars?: 1 | 2 | 3; gold?: boolean; served?: number; target?: number; recounts?: number; saved?: number; onContinue?: Tap; onRetry?: Tap }
export declare function ResultScreen(props: ResultScreenProps): El;
export interface BadgeScreenProps extends Screen { world?: World; onContinue?: Tap }
export declare function BadgeScreen(props: BadgeScreenProps): El;
export interface ClosedScreenProps extends Screen { stage?: Stage; served?: number; min?: number; saved?: number; onRetry?: Tap; onMap?: Tap }
export declare function ClosedScreen(props: ClosedScreenProps): El;
export interface HelpDialogProps { onNoTimer?: Tap; onMorePatience?: Tap; onNoThanks?: Tap }
export declare function HelpDialog(props: HelpDialogProps): El;
export interface PauseDialogProps { settingsOnly?: boolean; settings?: Partial<Settings>; onChange?: (settings: Settings) => void; onContinue?: Tap; onRetry?: Tap; onMap?: Tap }
export declare function PauseDialog(props: PauseDialogProps): El;
export interface CountdownProps { count?: 1 | 2 | 3 }
export declare function Countdown(props: CountdownProps): El;
export interface TurnPhoneScreenProps extends Screen { onPlay?: Tap }
export declare function TurnPhoneScreen(props: TurnPhoneScreenProps): El;
export interface CashProps { value: CashValue; width?: number }
export declare function Cash(props: CashProps): El;
export interface MoneyDrawerProps { width?: number; hint?: CashValue; onPick?: (value: CashValue) => void }
export declare function MoneyDrawer(props: MoneyDrawerProps): El;
export interface ChangeTrayProps { width?: number; money?: CashValue[]; right?: boolean }
export declare function ChangeTray(props: ChangeTrayProps): El;
export interface ChangeBlocksProps { total: number; paid: 10 | 20; compact?: boolean }
export declare function ChangeBlocks(props: ChangeBlocksProps): El;
export interface MarketSceneProps extends ShopSceneProps { layer?: 'all' | 'back' | 'awning' | 'counter' }
export declare function MarketScene(props: MarketSceneProps): El;
export interface MarketShiftScreenProps extends Omit<ShiftScreenProps, 'step'> {
  step?: 'ask' | 'give' | 'pay' | 'take' | 'change' | 'right' | 'done' | 'leave'; paid?: 10 | 20; tray?: CashValue[]; onPick?: (value: CashValue) => void;
}
export declare function MarketShiftScreen(props: MarketShiftScreenProps): El;
export interface MarketMapScreenProps extends Omit<MapScreenProps, 'onMarket'> { onBakery?: Tap }
export declare function MarketMapScreen(props: MarketMapScreenProps): El;
export interface BakerySceneProps extends MarketSceneProps { wedding?: boolean }
export declare function BakeryScene(props: BakerySceneProps): El;
export interface BakeryShiftScreenProps extends Omit<MarketShiftScreenProps, 'items' | 'step' | 'paid'> {
  items?: Array<{ kind: Bread; count: number; price: number; known?: boolean }>; boxes?: 0 | 1 | 2; sum?: 0 | 1 | 2; correct?: boolean;
  trays?: Array<{ kind: Bread; count: number; box?: 0 | 1 | 2 }>; nextTray?: number; closed?: boolean; packLeft?: boolean;
  step?: 'pack' | 'ask' | 'give' | 'pay' | 'take' | 'change' | 'right' | 'done' | 'leave'; paid?: 10 | 20 | 50; name?: string; onTray?: (index: number) => void;
}
export declare function BakeryShiftScreen(props: BakeryShiftScreenProps): El;
export interface BakeryMapScreenProps extends Omit<MapScreenProps, 'onMarket'> { onMinimarket?: Tap }
export declare function BakeryMapScreen(props: BakeryMapScreenProps): El;
export interface BreadGroupProps { kind: Bread; count: number; price?: number | null; boxes?: 0 | 1 | 2; only?: boolean; wide?: boolean; onClick?: Tap }
export declare function BreadGroup(props: BreadGroupProps): El;
export interface BreadTrayProps { kind: Bread; count: number; width?: number; onClick?: Tap }
export declare function BreadTray(props: BreadTrayProps): El;
export interface PackingBoxProps { bread?: Bread[]; closed?: boolean; width?: number }
export declare function PackingBox(props: PackingBoxProps): El;
export interface GiftBoxProps { width?: number; label?: string }
export declare function GiftBox(props: GiftBoxProps): El;
export interface WeddingCakeProps { tiers?: 0 | 1 | 2 | 3; width?: number }
export declare function WeddingCake(props: WeddingCakeProps): El;
export interface MultiplyBlocksProps { a: number; b: number; compact?: boolean }
export declare function MultiplyBlocks(props: MultiplyBlocksProps): El;
export interface JumpLineProps { numbers: number[]; compact?: boolean }
export declare function JumpLine(props: JumpLineProps): El;
export interface NameSignProps extends Style { children: React.ReactNode }
export declare function NameSign(props: NameSignProps): El;
export interface ScannerProps { reading?: number | '?' | null; width?: number; label?: string }
export declare function Scanner(props: ScannerProps): El;
export interface ConveyorBeltProps { width?: number }
export declare function ConveyorBelt(props: ConveyorBeltProps): El;
export interface BeltItemProps { kind: MinimarketGood; count?: 1 | 2 | 3 | 4 | 5; price?: number | null; bundle?: boolean; searching?: boolean; slide?: number; wide?: boolean; two?: boolean; onClick?: Tap }
export declare function BeltItem(props: BeltItemProps): El;
export interface PriceShelfProps { item: MinimarketGood; goods: Array<{ kind: MinimarketGood; price: number }>; point?: boolean; width?: number; height?: number; onPick?: (kind: MinimarketGood) => void; onClose?: Tap }
export declare function PriceShelf(props: PriceShelfProps): El;
export interface MinimarketSceneProps extends MarketSceneProps { evening?: boolean; sign?: boolean }
export declare function MinimarketScene(props: MinimarketSceneProps): El;
export interface MinimarketShiftScreenProps extends Omit<MarketShiftScreenProps, 'items' | 'step' | 'paid' | 'guide'> {
  items?: Array<{ kind: MinimarketGood; count: number; price: number; known?: boolean; missing?: boolean; scanned?: boolean; sliding?: boolean }>; sum?: 0 | 1 | 2; correct?: boolean;
  step?: 'ask' | 'give' | 'pay' | 'take' | 'change' | 'right' | 'done' | 'leave' | 'choose'; paid?: 20 | 50 | 100; name?: string; reading?: number | '?' | null; guide?: number;
  other?: { look: Look; patience?: number; behind?: Look; leaving?: boolean }; candidates?: Array<{ look: Look; patience?: number }>;
  shelf?: { item: MinimarketGood; goods: PriceShelfProps['goods']; wrong?: number };
  onItem?: (index: number) => void; onQueue?: (index: 0 | 1) => void; onShelf?: (kind: MinimarketGood) => void; onShelfClose?: Tap;
}
export declare function MinimarketShiftScreen(props: MinimarketShiftScreenProps): El;
export interface MinimarketMapScreenProps extends Omit<MapScreenProps, 'onMarket'> { onHypermarket?: Tap }
export declare function MinimarketMapScreen(props: MinimarketMapScreenProps): El;
export interface HypermarketSceneProps extends MarketSceneProps { night?: boolean; clock?: string; sign?: boolean }
export declare function HypermarketScene(props: HypermarketSceneProps): El;
export interface DealItemProps { kind: GoodsKind; count?: 1 | 3 | 4 | 5 | 6; deal?: Deal | null; solved?: boolean; price?: number | null; slide?: number; wide?: boolean; two?: boolean; withBig?: boolean; onClick?: Tap }
export declare function DealItem(props: DealItemProps): El;
export interface PromoSignProps { deal?: Deal | Percent | 'boxes' | 'shells' }
export declare function PromoSign(props: PromoSignProps): El;
export interface HalfMarkProps { size?: number }
export declare function HalfMark(props: HalfMarkProps): El;
export interface AnnouncementProps { kind?: 'soon' | 'start' | 'over'; compact?: boolean }
export declare function Announcement(props: AnnouncementProps): El;
export declare function RushMark(): El;
export interface HalfBlocksProps { number: number; compact?: boolean }
export declare function HalfBlocks(props: HalfBlocksProps): El;
export interface FreeGroupsProps { kind: GoodsKind; count?: 3 | 4 | 5 | 6 }
export declare function FreeGroups(props: FreeGroupsProps): El;
export interface HypermarketShiftScreenProps extends Omit<MarketShiftScreenProps, 'items' | 'paid' | 'guide'> {
  items?: Array<{ kind: GoodsKind; count?: number; price: number; known?: boolean; sliding?: boolean }>; deal?: Deal; sum?: 0 | 1 | 2; correct?: boolean; paid?: 50 | 100 | 150 | 200; name?: string; reading?: number | null; guide?: number;
  announce?: 'soon' | 'start' | 'over'; arriving?: boolean; hurry?: boolean; shopClock?: string; onItem?: (index: number) => void;
}
export declare function HypermarketShiftScreen(props: HypermarketShiftScreenProps): El;
export interface HypermarketMapScreenProps extends Omit<MapScreenProps, 'onMarket'> { onBranches?: Tap }
export declare function HypermarketMapScreen(props: HypermarketMapScreenProps): El;
export interface BranchSceneProps extends MarketSceneProps { city?: City; uncovered?: number; signX?: number; signY?: number; signWidth?: number }
export declare function BranchScene(props: BranchSceneProps): El;
export interface BranchItem { kind: BranchGood | 'payung' | 'tas'; count?: number; price: number; percent?: Percent; boxed?: boolean; shells?: boolean; known?: boolean; sliding?: boolean }
export interface BranchShiftScreenProps extends Omit<HypermarketShiftScreenProps, 'items' | 'deal' | 'paid' | 'sum' | 'announce' | 'arriving' | 'hurry' | 'shopClock'> {
  items?: BranchItem[]; sum?: number; paid?: Payment; puppet?: boolean; uncovered?: number;
}
export declare function BranchShiftScreen(props: BranchShiftScreenProps): El;
export interface BranchMapScreenProps extends Omit<MapScreenProps, 'onMarket'> { onHome?: Tap }
export declare function BranchMapScreen(props: BranchMapScreenProps): El;
export interface ProfitReportScreenProps extends Screen { stage?: Stage; sold?: number; cost?: number; typed?: string; miss?: 0 | 1 | 2 | 3; correct?: boolean; onKey?: (key: PadKey) => void; onContinue?: Tap }
export declare function ProfitReportScreen(props: ProfitReportScreenProps): El;
export interface EndingScreenProps extends Screen { picture?: 1 | 2 | 3 | 4 | 5; line?: number; onDone?: Tap }
export declare function EndingScreen(props: EndingScreenProps): El;
export interface SouvenirItemProps { kind: BranchItem['kind']; count?: number; price?: number | null; percent?: Percent; boxed?: boolean; shells?: boolean; solved?: boolean; slide?: number; wide?: boolean; two?: boolean; loose?: boolean; onClick?: Tap }
export declare function SouvenirItem(props: SouvenirItemProps): El;
export interface SouvenirBoxProps { kind?: BranchGood; width?: number }
export declare function SouvenirBox(props: SouvenirBoxProps): El;
export interface PercentMarkProps extends Style { percent?: Percent }
export declare function PercentMark(props: PercentMarkProps): El;
export interface ShellProps extends Style { width?: number; label?: string }
export declare function Shell(props: ShellProps): El;
export interface PercentBarProps { number?: number; percent?: Percent; compact?: boolean }
export declare function PercentBar(props: PercentBarProps): El;
export interface ShellGroupsProps { count?: number; compact?: boolean }
export declare function ShellGroups(props: ShellGroupsProps): El;
export interface BoxRowsProps { boxes?: 1 | 2 | 3; price?: number }
export declare function BoxRows(props: BoxRowsProps): El;
export interface StepListProps { numbers?: number[] }
export declare function StepList(props: StepListProps): El;
export interface PuppetBubbleProps { children?: React.ReactNode }
export declare function PuppetBubble(props: PuppetBubbleProps): El;
export interface TicketProps { to?: 'Yogyakarta' | 'Bali' | 'Jakarta' | 'Warung'; width?: number }
export declare function Ticket(props: TicketProps): El;
export interface PlayerButtonProps { who?: Player; onClick?: Tap }
export declare function PlayerButton(props: PlayerButtonProps): El;
export interface PlayerCardProps { who?: Player; chosen?: boolean; width?: number; height?: number; kid?: number; onClick?: Tap }
export declare function PlayerCard(props: PlayerCardProps): El;
export interface ChoosePlayerScreenProps extends Screen { chosen?: Player | null; again?: boolean; onChoose?: (who: Player) => void; onDone?: (who: Player) => void; onBack?: Tap; onStory?: Tap }
export declare function ChoosePlayerScreen(props: ChoosePlayerScreenProps): El;
export interface OpeningScreenProps extends Screen { picture?: 1 | 2 | 3 | 4; onDone?: Tap }
export declare function OpeningScreen(props: OpeningScreenProps): El;
export interface ThoughtBubbleProps extends Style { small?: boolean }
export declare function ThoughtBubble(props: ThoughtBubbleProps): El;
export interface CalculatorProps extends Style { on?: boolean; width?: number }
export declare function Calculator(props: CalculatorProps): El;
export type FriendKind = 'oyen' | 'donat' | 'apel' | 'bola' | 'payung' | 'kelapa' | 'pisang' | 'bajaj';
export type QuickMessage = 'again' | 'slow' | 'wait' | 'queue' | 'ready' | 'nice';
export interface FriendPicProps { kind?: FriendKind; size?: number }
export declare function FriendPic(props: FriendPicProps): El;
export interface FriendPillProps { kind?: FriendKind; children: React.ReactNode }
export declare function FriendPill(props: FriendPillProps): El;
export interface MessageCardProps { children: React.ReactNode; actions?: string[]; onAction?: (action: string) => void }
export declare function MessageCard(props: MessageCardProps): El;
export interface QuickMessagesProps { onSay?: (message: QuickMessage) => void }
export declare function QuickMessages(props: QuickMessagesProps): El;
export interface PriceSlipProps { kind?: GoodsKind; price: number; left?: number }
export declare function PriceSlip(props: PriceSlipProps): El;
export interface CodeTileProps { children?: string }
export declare function CodeTile(props: CodeTileProps): El;
export interface SoonGateProps { onClick?: Tap }
export declare function SoonGate(props: SoonGateProps): El;
export interface GuideScreenProps extends Screen { step?: 1 | 3 | 5 }
export declare function GuideScreen(props: GuideScreenProps): El;
export interface SoonMapScreenProps extends Screen {  }
export declare function SoonMapScreen(props: SoonMapScreenProps): El;
export interface MessageScreenProps extends Screen { message?: 'save' | 'offline' | 'rest' }
export declare function MessageScreen(props: MessageScreenProps): El;
export interface SettingsScreenProps extends Screen {  }
export declare function SettingsScreen(props: SettingsScreenProps): El;
export interface TabletShiftScreenProps extends Screen {  }
export declare function TabletShiftScreen(props: TabletShiftScreenProps): El;
export interface AppIconProps extends Screen {  }
export declare function AppIcon(props: AppIconProps): El;
export interface LinkPreviewProps extends Screen {  }
export declare function LinkPreview(props: LinkPreviewProps): El;
export interface AccountScreenProps extends Screen { view?: 'signin' | 'consent' | 'who' | 'profile' | 'stars' | 'parent' | 'delete' }
export declare function AccountScreen(props: AccountScreenProps): El;
export interface TogetherScreenProps extends Screen { view?: 'title' | 'card' | 'share' | 'type' | 'knock' | 'waiting' | 'jobs' | 'result' }
export declare function TogetherScreen(props: TogetherScreenProps): El;
export interface ItemsStationScreenProps extends Screen { state?: 'work' | 'away' | 'oyen' | 'paused' | 'leaving' }
export declare function ItemsStationScreen(props: ItemsStationScreenProps): El;
export interface MoneyStationScreenProps extends Screen { state?: 'price' | 'messages' }
export declare function MoneyStationScreen(props: MoneyStationScreenProps): El;
