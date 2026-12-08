import { SubscriptionBillingCycle, SubscriptionStatus } from '@prisma/client';
import { IsEnum, IsUUID } from 'class-validator';

export class AssignSubscriptionDto {
  @IsUUID()
  planId!: string;

  @IsEnum(SubscriptionBillingCycle)
  billingCycle!: SubscriptionBillingCycle;

  @IsEnum(SubscriptionStatus)
  status!: SubscriptionStatus;
}
