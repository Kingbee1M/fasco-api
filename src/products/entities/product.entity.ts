import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Color } from '../colors/entities/color.entity';
import { Tag } from '../../tags/entities/tag.entity';
import { ProductVariation } from '../types/product-variation.type';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 100 })
  sku!: string;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({
    name: 'price_in_kobo',
    type: 'bigint',
    transformer: {
      to: (value: number | undefined): number | undefined => value,
      from: (value: string | number | null): number =>
        value === null ? 0 : Number(value),
    },
  })
  priceInKobo!: number;

  @Column({ name: 'number_in_stock', type: 'int', default: 0 })
  numberInStock!: number;

  @Column({ name: 'cover_image', type: 'text', nullable: true })
  coverImage!: string | null;

  @Column({ type: 'text', array: true, nullable: true })
  gallery!: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  variation!: ProductVariation | null;

  @ManyToMany(() => Color)
  @JoinTable({
    name: 'product_colors',
    joinColumn: { name: 'product_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'color_id', referencedColumnName: 'id' },
  })
  colors!: Color[];

  @ManyToMany(() => Tag, (tag) => tag.products)
  @JoinTable({
    name: 'product_tags',
    joinColumn: { name: 'product_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tag_id', referencedColumnName: 'id' },
  })
  tags!: Tag[];

  @Column({ name: 'created_by', type: 'varchar', length: 255 })
  createdBy!: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @DeleteDateColumn({ name: 'deleted_at', nullable: true })
  deletedAt!: Date | null;
}