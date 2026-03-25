use anchor_lang::prelude::*;

declare_id!("EmPpwuoXHKWpg2zFzJ3cZNwdyKS8Kp7uJLpz4zEZiHuX");

#[program]
pub mod ewire_backend {
    use anchor_lang::system_program;

    use super::*;
    
    pub fn intialize(_ctx: Context<Intialize>) -> Result<()> {
        Ok(())
    }

    pub fn deposit(ctx: Context<Deposit>, deposit_amount: u64) -> Result<()> {
        let vault = ctx.accounts.vault.to_account_info();
        let contractor = ctx.accounts.contractor.to_account_info();
        let sys_program = ctx.accounts.system_program.to_account_info();
        let cpi = CpiContext::new(
            sys_program,
            system_program::Transfer {
                from: contractor,
                to: vault
            },
        );
        system_program::transfer(cpi, deposit_amount)?;
        Ok(())  
    }

    pub fn withdraw(ctx: Context<Withdraw>) -> Result<()> {
        let vault = ctx.accounts.vault.to_account_info();
        let client = ctx.accounts.client.to_account_info();
        let balance = vault.lamports();
        **vault.try_borrow_mut_lamports()? -= balance;
        **client.try_borrow_mut_lamports()? += balance;
        Ok(())
    }
}

#[account]
pub struct Vault {
    pub amount: u32
}

#[derive(Accounts)] 
pub struct Intialize<'info> {
    #[account(init, payer = signer, space = 8 + 8)]
    pub vault: Account<'info, Vault>,
    #[account(mut)]
    pub signer: Signer<'info>,
    pub system_program: Program<'info, System> 
}

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut)]
    pub vault: Account<'info, Vault>,
    #[account(mut)]
    pub contractor: Signer<'info>,
    pub system_program: Program<'info, System>
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(mut)]
    pub vault: Account<'info, Vault>,
    #[account(mut)]
    pub client: SystemAccount<'info>,
    pub system_program: Program<'info, System>
}