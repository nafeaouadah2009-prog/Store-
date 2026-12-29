/**
 * CreatorFlow — Phase 15.1 Design System Component Foundation Barrel
 * Unified re-exports for buttons, cards, form controls, navigation,
 * feedback, data display, iconography, and workflow primitives.
 */

export { Button, IconButton } from './Button';
export type { ButtonProps, ButtonSize, ButtonVariant, IconButtonProps } from './Button';

export { StudioIcon } from './Icon';
export type { StudioIconProps } from './Icon';

export {
  Card,
  InfoCard,
  PageHeader,
  SectionPanel,
  MetadataRow,
  KpiTile,
  SegmentedControl,
} from './WorkspacePrimitives';
export type { CardProps, CardVariant, InfoCardProps } from './WorkspacePrimitives';

export {
  FieldMessage,
  FormField,
  Input,
  SearchInput,
  Textarea,
  Select,
  DatePicker,
  Checkbox,
  RadioGroup,
  Switch,
} from './FormControls';
export type {
  FieldMessageProps,
  FormFieldProps,
  InputProps,
  SearchInputProps,
  TextareaProps,
  SelectOption,
  SelectProps,
  DatePickerProps,
  CheckboxProps,
  RadioGroupOption,
  RadioGroupProps,
  SwitchProps,
} from './FormControls';

export {
  NavItem,
  Breadcrumbs,
  Tabs,
  MobileNavItem,
} from './NavigationPrimitives';
export type {
  NavItemProps,
  BreadcrumbItem,
  BreadcrumbsProps,
  TabOption,
  TabsProps,
  MobileNavItemProps,
} from './NavigationPrimitives';

export { Alert, ConfirmDialog } from './FeedbackPrimitives';
export type { AlertProps, AlertTone, ConfirmDialogProps } from './FeedbackPrimitives';

export {
  DemoDataBanner,
  MilestoneBanner,
  LoadingSkeleton,
  EmptyState,
  ErrorState,
  SuccessState,
} from './StateViews';
export type { SuccessStateProps } from './StateViews';

export { ModalDialog } from './ModalDialog';
export { DropdownMenu } from './DropdownMenu';
export type { DropdownMenuItem } from './DropdownMenu';
export { Tooltip } from './Tooltip';
export { ToastProvider, useToast } from './ToastProvider';
export type { ToastInput, ToastTone } from './ToastProvider';

export {
  StatusBadge,
  PriorityBadge,
  ProgressBar,
  Avatar,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableHeaderCell,
  TableCell,
  ListItem,
  StatDisplay,
} from './DataDisplay';
export type {
  StatusBadgeProps,
  PriorityBadgeProps,
  PriorityLevel,
  ProgressBarProps,
  AvatarProps,
  TableProps,
  TableHeaderCellProps,
  TableCellProps,
  ListItemProps,
  StatDisplayProps,
} from './DataDisplay';

export { WorkflowProgressBar } from './WorkflowProgressBar';
export {
  SmartWorkflowAssistant,
  SMART_WIZARD_DRAFT_STORAGE_KEY,
  buildWizardDraftKey,
  readWizardDraft,
  writeWizardDraft,
  clearWizardDraft,
} from './SmartWorkflowAssistant';
export type {
  SmartWorkflowAssistantProps,
  WizardStepDefinition,
  WizardStepRenderContext,
} from './SmartWorkflowAssistant';
