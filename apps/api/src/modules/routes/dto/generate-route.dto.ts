import { Type } from 'class-transformer';
import {
  IsDefined,
  IsNumber,
  IsObject,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class CoordinatesDto {
  @IsNumber()
  @Min(-90)
  @Max(90)
  lat!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  lng!: number;
}

export class GenerateRouteDto {
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => CoordinatesDto)
  start!: CoordinatesDto;

  @IsNumber()
  @Min(1000)
  @Max(50000)
  distanceMeters!: number;
}
