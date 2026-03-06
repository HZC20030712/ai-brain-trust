import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDto, LoginDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    // Check if user exists
    const existingUser = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: dto.email }, { username: dto.username }],
      },
    });

    if (existingUser) {
      throw new ConflictException('User with this email or username already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        username: dto.username,
        email: dto.email,
        passwordHash,
        avatarUrl: dto.avatarUrl,
      },
      select: {
        userId: true,
        username: true,
        email: true,
        avatarUrl: true,
        createdAt: true,
      },
    });

    // Generate token
    const token = this.generateToken(user);

    return {
      user: {
        id: user.userId.toString(),
        username: user.username,
        email: user.email,
        avatarUrl: user.avatarUrl,
      },
      token,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Use synchronous version for compatibility
    const isPasswordValid = bcrypt.compareSync(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = this.generateToken(user);

    return {
      user: {
        id: user.userId.toString(),
        username: user.username,
        email: user.email,
        avatarUrl: user.avatarUrl,
      },
      token,
    };
  }

  async validateUser(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { userId: BigInt(userId) },
      select: {
        userId: true,
        username: true,
        email: true,
        avatarUrl: true,
        status: true,
      },
    });

    if (!user || user.status === 0) {
      throw new UnauthorizedException('User not found or disabled');
    }

    return {
      userId: Number(user.userId),
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl,
    };
  }

  async validateUserByCredentials(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || user.status === 0) {
      return null;
    }

    // Debug: check password hash exists
    if (!user.passwordHash) {
      console.error('Password hash is missing for user:', email);
      return null;
    }

    // Use synchronous version for compatibility
    let isPasswordValid = false;
    try {
      isPasswordValid = bcrypt.compareSync(password, user.passwordHash);
    } catch (err) {
      console.error('bcrypt error:', err);
      return null;
    }

    if (!isPasswordValid) {
      return null;
    }

    return {
      userId: Number(user.userId),
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl,
    };
  }

  private generateToken(user: any): string {
    const payload = {
      sub: String(user.userId),
      username: user.username,
      email: user.email,
    };
    return this.jwtService.sign(payload);
  }
}
