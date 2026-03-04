import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: Partial<PrismaService>;
  let jwt: Partial<JwtService>;

  const mockUser = {
    userId: BigInt(1),
    username: 'testuser',
    email: 'test@example.com',
    passwordHash: '$2b$10$testhash',
    avatarUrl: null,
    status: 1,
  };

  beforeEach(async () => {
    prisma = {
      user: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn().mockResolvedValue(mockUser),
        create: jest.fn().mockResolvedValue(mockUser),
      },
    };

    jwt = {
      sign: jest.fn().mockReturnValue('mock-jwt-token'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    it('should register a new user', async () => {
      const dto = {
        username: 'newuser',
        email: 'new@example.com',
        password: 'password123',
      };

      const result = await service.register(dto);

      expect(prisma.user.create).toHaveBeenCalled();
      expect(result.token).toBeDefined();
    });

    it('should throw ConflictException when user exists', async () => {
      (prisma.user.findFirst as jest.Mock).mockResolvedValue(mockUser);

      const dto = {
        username: 'existing',
        email: 'existing@example.com',
        password: 'password123',
      };

      await expect(service.register(dto)).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('should login with valid credentials', async () => {
      const dto = {
        email: 'test@example.com',
        password: 'password123',
      };

      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true);

      const result = await service.login(dto);

      expect(result.token).toBeDefined();
      expect(result.user.email).toBe('test@example.com');
    });

    it('should throw UnauthorizedException with invalid password', async () => {
      const dto = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      jest.spyOn(bcrypt, 'compare').mockResolvedValue(false);

      await expect(service.login(dto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException for non-existent user', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      const dto = {
        email: 'nonexistent@example.com',
        password: 'password123',
      };

      await expect(service.login(dto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('validateUser', () => {
    it('should return user data for valid user', async () => {
      const result = await service.validateUser(1);

      expect(result.email).toBe('test@example.com');
    });

    it('should throw UnauthorizedException for disabled user', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        ...mockUser,
        status: 0,
      });

      await expect(service.validateUser(1)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('validateUserByCredentials', () => {
    it('should validate user credentials', async () => {
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true);

      const result = await service.validateUserByCredentials('test@example.com', 'password123');

      expect(result).toBeDefined();
      expect(result?.email).toBe('test@example.com');
    });

    it('should return null for invalid credentials', async () => {
      jest.spyOn(bcrypt, 'compare').mockResolvedValue(false);

      const result = await service.validateUserByCredentials('test@example.com', 'wrong');

      expect(result).toBeNull();
    });
  });
});
